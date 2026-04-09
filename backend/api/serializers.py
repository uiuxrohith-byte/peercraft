from rest_framework import serializers
from .models import User, SkillListing, Session, CreditTransaction, VerificationSubmission


class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ['id', 'name', 'initials', 'email', 'credits', 'skills_offer',
                  'skills_want', 'language', 'rating', 'verified_badges', 'color']


class SkillListingSerializer(serializers.ModelSerializer):
    user_name = serializers.CharField(source='user.name', read_only=True)
    user_initials = serializers.CharField(source='user.initials', read_only=True)
    user_color = serializers.CharField(source='user.color', read_only=True)
    user_id = serializers.IntegerField(source='user.id', read_only=True)

    class Meta:
        model = SkillListing
        fields = ['id', 'user_id', 'user_name', 'user_initials', 'user_color',
                  'name', 'skill', 'category', 'level', 'credits_per_hour',
                  'rating', 'sessions_count', 'tags', 'availability',
                  'description', 'is_verified', 'is_active']


class SessionSerializer(serializers.ModelSerializer):
    instructor_name = serializers.CharField(source='instructor.name', read_only=True)
    instructor_initials = serializers.CharField(source='instructor.initials', read_only=True)
    instructor_color = serializers.CharField(source='instructor.color', read_only=True)
    learner_name = serializers.CharField(source='learner.name', read_only=True)

    class Meta:
        model = Session
        fields = ['id', 'listing_id', 'learner_id', 'instructor_id',
                  'instructor_name', 'instructor_initials', 'instructor_color',
                  'learner_name', 'skill', 'status', 'scheduled_time',
                  'duration_hours', 'credits', 'created_at']


class TransactionSerializer(serializers.ModelSerializer):
    class Meta:
        model = CreditTransaction
        fields = ['id', 'transaction_type', 'amount', 'description', 'session_label', 'created_at']


class VerificationSerializer(serializers.ModelSerializer):
    submitter_name = serializers.CharField(source='submitter.name', read_only=True)
    submitter_initials = serializers.CharField(source='submitter.initials', read_only=True)
    submitter_color = serializers.CharField(source='submitter.color', read_only=True)

    class Meta:
        model = VerificationSubmission
        fields = ['id', 'submitter_id', 'submitter_name', 'submitter_initials',
                  'submitter_color', 'skill', 'artifact_link', 'description',
                  'status', 'created_at']
