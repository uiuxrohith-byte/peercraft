from django.db import transaction as db_transaction
from rest_framework.decorators import api_view
from rest_framework.response import Response
from rest_framework import status
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity
import numpy as np

from .models import User, SkillListing, Session, CreditTransaction, VerificationSubmission
from .serializers import (UserSerializer, SkillListingSerializer, SessionSerializer,
                           TransactionSerializer, VerificationSerializer)


# ── Auth ──────────────────────────────────────────────────────────────────────

@api_view(['POST'])
def login(request):
    email = request.data.get('email', '').lower()
    password = request.data.get('password', '')
    try:
        user = User.objects.get(email=email, password=password)
        return Response({'success': True, 'user': UserSerializer(user).data})
    except User.DoesNotExist:
        return Response({'success': False, 'error': 'Invalid email or password.'}, status=400)


@api_view(['POST'])
def register(request):
    data = request.data
    if User.objects.filter(email=data.get('email', '').lower()).exists():
        return Response({'success': False, 'error': 'Email already registered.'}, status=400)
    user = User.objects.create(
        name=data.get('name', ''),
        initials=''.join(w[0].upper() for w in data.get('name', 'U S').split()[:2]),
        email=data.get('email', '').lower(),
        password=data.get('password', ''),
        skills_offer=[s.strip() for s in data.get('skills_offer', '').split(',') if s.strip()],
        skills_want=[s.strip() for s in data.get('skills_want', '').split(',') if s.strip()],
        language=data.get('language', 'English'),
        credits=5,
        color='av-purple',
    )
    return Response({'success': True, 'user': UserSerializer(user).data})


# ── Listings ──────────────────────────────────────────────────────────────────

@api_view(['GET'])
def listings(request):
    category = request.GET.get('category', '')
    search = request.GET.get('search', '')
    qs = SkillListing.objects.filter(is_active=True).select_related('user')
    if category and category != 'All':
        qs = qs.filter(category=category)
    if search:
        qs = [l for l in qs if
              search.lower() in l.skill.lower() or
              search.lower() in l.user.name.lower() or
              any(search.lower() in t.lower() for t in l.tags)]
    else:
        qs = list(qs)
    return Response(SkillListingSerializer(qs, many=True).data)


# ── Smart Matching ─────────────────────────────────────────────────────────────

@api_view(['POST'])
def match(request):
    query = request.data.get('query', '')
    if not query:
        return Response({'error': 'Query required'}, status=400)

    all_listings = list(SkillListing.objects.filter(is_active=True).select_related('user'))
    if not all_listings:
        return Response([])

    descriptions = [query] + [' '.join(l.tags) + ' ' + l.description for l in all_listings]

    try:
        tfidf = TfidfVectorizer(stop_words='english').fit_transform(descriptions)
        sims = cosine_similarity(tfidf[0:1], tfidf[1:]).flatten()
    except Exception:
        sims = np.zeros(len(all_listings))

    results = []
    for i, listing in enumerate(all_listings):
        sim_score = float(sims[i])
        rating_score = listing.rating / 5.0
        avail_score = 0.9
        S = 0.4 * sim_score + 0.35 * rating_score + 0.25 * avail_score
        score = min(int(round(S * 100)), 97)
        data = SkillListingSerializer(listing).data
        data['score'] = score
        data['sim_pct'] = int(round(sim_score * 40))
        data['rating_pct'] = int(round(rating_score * 35))
        data['avail_pct'] = 23
        results.append(data)

    results.sort(key=lambda x: x['score'], reverse=True)
    return Response(results[:5])


# ── Sessions ──────────────────────────────────────────────────────────────────

@api_view(['GET'])
def sessions(request):
    user_id = request.GET.get('user_id')
    if not user_id:
        return Response({'error': 'user_id required'}, status=400)
    qs = Session.objects.filter(learner_id=user_id).select_related('learner', 'instructor').order_by('-created_at')
    return Response(SessionSerializer(qs, many=True).data)


@api_view(['POST'])
def book_session(request):
    user_id = request.data.get('user_id')
    listing_id = request.data.get('listing_id')
    slot = request.data.get('slot', 'TBD')

    try:
        user = User.objects.get(id=user_id)
        listing = SkillListing.objects.select_related('user').get(id=listing_id)
    except (User.DoesNotExist, SkillListing.DoesNotExist):
        return Response({'error': 'Not found'}, status=404)

    if user.credits < listing.credits_per_hour:
        return Response({'error': 'Insufficient credits'}, status=400)

    with db_transaction.atomic():
        user.credits -= listing.credits_per_hour
        user.save()

        sess = Session.objects.create(
            listing=listing,
            learner=user,
            instructor=listing.user,
            skill=listing.skill,
            status='upcoming',
            scheduled_time=slot,
            duration_hours=1,
            credits=listing.credits_per_hour,
        )

        CreditTransaction.objects.create(
            user=user,
            transaction_type='spend',
            amount=listing.credits_per_hour,
            description=f'Booked {listing.skill} with {listing.user.name}',
            session_label=f'{listing.skill} – 1hr',
        )

        listing.sessions_count += 1
        listing.save()

    return Response({
        'success': True,
        'session': SessionSerializer(sess).data,
        'new_credits': user.credits,
    })


@api_view(['POST'])
def end_session(request):
    session_id = request.data.get('session_id')
    try:
        sess = Session.objects.select_related('learner', 'instructor').get(id=session_id)
    except Session.DoesNotExist:
        return Response({'error': 'Session not found'}, status=404)

    with db_transaction.atomic():
        sess.status = 'completed'
        sess.save()

        learner = sess.learner
        learner.credits += sess.credits
        learner.save()

        CreditTransaction.objects.create(
            user=learner,
            transaction_type='earn',
            amount=sess.credits,
            description=f'Completed {sess.skill} session',
            session_label=f'{sess.skill} – 1hr',
        )

    return Response({'success': True, 'new_credits': learner.credits, 'session': SessionSerializer(sess).data})


# ── Wallet ────────────────────────────────────────────────────────────────────

@api_view(['GET'])
def wallet(request):
    user_id = request.GET.get('user_id')
    try:
        user = User.objects.get(id=user_id)
    except User.DoesNotExist:
        return Response({'error': 'Not found'}, status=404)
    txns = CreditTransaction.objects.filter(user=user).order_by('-created_at')
    earned = sum(t.amount for t in txns if t.transaction_type == 'earn')
    spent = sum(t.amount for t in txns if t.transaction_type == 'spend')
    return Response({
        'balance': user.credits,
        'total_earned': earned,
        'total_spent': spent,
        'transactions': TransactionSerializer(txns, many=True).data,
    })


# ── Verification ──────────────────────────────────────────────────────────────

@api_view(['GET'])
def verifications(request):
    qs = VerificationSubmission.objects.select_related('submitter').order_by('-created_at')
    return Response(VerificationSerializer(qs, many=True).data)


@api_view(['POST'])
def submit_verification(request):
    user_id = request.data.get('user_id')
    try:
        user = User.objects.get(id=user_id)
    except User.DoesNotExist:
        return Response({'error': 'Not found'}, status=404)
    sub = VerificationSubmission.objects.create(
        submitter=user,
        skill=request.data.get('skill', ''),
        artifact_link=request.data.get('artifact_link', ''),
        description=request.data.get('description', ''),
    )
    return Response({'success': True, 'submission': VerificationSerializer(sub).data})


@api_view(['POST'])
def approve_verification(request):
    sub_id = request.data.get('submission_id')
    try:
        sub = VerificationSubmission.objects.select_related('submitter').get(id=sub_id)
    except VerificationSubmission.DoesNotExist:
        return Response({'error': 'Not found'}, status=404)
    sub.status = 'approved'
    sub.save()
    user = sub.submitter
    if sub.skill not in user.verified_badges:
        user.verified_badges.append(sub.skill)
        user.save()
    return Response({'success': True})


# ── Analytics ─────────────────────────────────────────────────────────────────

@api_view(['GET'])
def analytics(request):
    user_id = request.GET.get('user_id')
    try:
        user = User.objects.get(id=user_id)
    except User.DoesNotExist:
        return Response({'error': 'Not found'}, status=404)
    sessions_done = Session.objects.filter(learner=user, status='completed').count()
    txns = CreditTransaction.objects.filter(user=user)
    earned = sum(t.amount for t in txns if t.transaction_type == 'earn')
    return Response({
        'credits': user.credits,
        'sessions_completed': sessions_done,
        'total_earned': earned,
        'match_accuracy': 87,
        'session_completion_rate': 82,
        'keyword_baseline': 61,
        'circulation_rate': 1.2,
    })
