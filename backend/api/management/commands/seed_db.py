from django.core.management.base import BaseCommand
from api.models import User, SkillListing, Session, CreditTransaction, VerificationSubmission


class Command(BaseCommand):
    help = 'Seed the database with demo data'

    def handle(self, *args, **kwargs):
        self.stdout.write('Clearing existing data...')
        VerificationSubmission.objects.all().delete()
        CreditTransaction.objects.all().delete()
        Session.objects.all().delete()
        SkillListing.objects.all().delete()
        User.objects.all().delete()

        self.stdout.write('Creating users...')
        gk = User.objects.create(name='Gnanamurasu K', initials='GK', email='gk@peercraft.in', password='pass123', credits=14,
            skills_offer=['React', 'UI Design', 'Figma'], skills_want=['Python', 'Data Structures'],
            language='Tamil', rating=4.6, verified_badges=['React JS', 'UI Design'], color='av-purple')

        pk = User.objects.create(name='Pavan Kumar G', initials='PK', email='pk@peercraft.in', password='pass123', credits=26,
            skills_offer=['Node.js', 'Docker', 'REST API'], skills_want=['Tamil Language', 'Music'],
            language='Telugu', rating=4.8, verified_badges=['Node.js'], color='av-teal')

        rs = User.objects.create(name='Rohithganesh S', initials='RS', email='rs@peercraft.in', password='pass123', credits=19,
            skills_offer=['Python', 'ML', 'pandas'], skills_want=['Guitar', 'React'],
            language='Tamil', rating=4.7, verified_badges=['Python'], color='av-coral')

        tr = User.objects.create(name='Thirumurugan R', initials='TR', email='tr@peercraft.in', password='pass123', credits=31,
            skills_offer=['Tamil Language', 'Classical Tamil', 'Written Tamil'], skills_want=['Docker', 'Node.js'],
            language='Tamil', rating=4.9, verified_badges=['Tamil Language', 'Classical Tamil'], color='av-amber')

        self.stdout.write('Creating skill listings...')
        l1 = SkillListing.objects.create(user=tr, name='Tamil Language (Expert)', skill='Tamil Language', category='Language',
            level='Expert', credits_per_hour=1, rating=4.9, sessions_count=28,
            tags=['Tamil', 'Spoken Tamil', 'Written Tamil', 'Classical Tamil'],
            availability=['Mon 6pm', 'Wed 6pm', 'Fri 5pm'],
            description='Expert Tamil instructor. Covers spoken, written and classical Tamil.', is_verified=True)

        l2 = SkillListing.objects.create(user=rs, name='Python + ML (Expert)', skill='Python', category='Tech',
            level='Expert', credits_per_hour=1, rating=4.7, sessions_count=22,
            tags=['Python', 'Machine Learning', 'pandas', 'scikit-learn'],
            availability=['Tue 7pm', 'Thu 7pm', 'Sat 10am'],
            description='Full data science workflow: Python, pandas, ML models, REST APIs.', is_verified=True)

        l3 = SkillListing.objects.create(user=pk, name='Node.js & Docker (Expert)', skill='Node.js', category='Tech',
            level='Expert', credits_per_hour=1, rating=4.8, sessions_count=17,
            tags=['Node.js', 'Docker', 'REST API', 'Express'],
            availability=['Mon 7pm', 'Wed 7pm', 'Fri 7pm'],
            description='Backend development, containerization, API design.', is_verified=True)

        l4 = SkillListing.objects.create(user=gk, name='React & UI Design (Expert)', skill='React', category='Tech',
            level='Expert', credits_per_hour=1, rating=4.6, sessions_count=14,
            tags=['React', 'UI Design', 'Figma', 'CSS'],
            availability=['Tue 6pm', 'Thu 6pm', 'Sat 11am'],
            description='React 18, hooks, UI component design and Figma prototyping.', is_verified=True)

        l5 = SkillListing.objects.create(user=tr, name='Tamil for Beginners', skill='Tamil Language', category='Language',
            level='Beginner', credits_per_hour=1, rating=4.5, sessions_count=11,
            tags=['Tamil', 'Conversational Tamil', 'Grammar'],
            availability=['Mon 5pm', 'Thu 5pm'],
            description='Simple spoken Tamil for non-native speakers.', is_verified=False)

        l6 = SkillListing.objects.create(user=rs, name='Data Structures in Python', skill='Data Structures', category='Tech',
            level='Intermediate', credits_per_hour=1, rating=4.6, sessions_count=9,
            tags=['Data Structures', 'Python', 'Algorithms', 'DSA'],
            availability=['Wed 5pm', 'Sat 2pm'],
            description='Arrays, linked lists, trees, graphs using Python.', is_verified=True)

        self.stdout.write('Creating sessions...')
        s1 = Session.objects.create(listing=l1, learner=gk, instructor=tr, skill='Tamil Language',
            status='live', scheduled_time='Today 6:00 PM', duration_hours=1, credits=1)

        s2 = Session.objects.create(listing=l2, learner=gk, instructor=rs, skill='Python Basics',
            status='upcoming', scheduled_time='Tomorrow 7:00 PM', duration_hours=1, credits=1)

        s3 = Session.objects.create(listing=l3, learner=gk, instructor=pk, skill='Node.js',
            status='completed', scheduled_time='Yesterday 7:00 PM', duration_hours=1, credits=1)

        self.stdout.write('Creating transactions...')
        CreditTransaction.objects.create(user=gk, transaction_type='earn', amount=2,
            description='Taught React to Pavan Kumar G', session_label='React – 2hr session')
        CreditTransaction.objects.create(user=gk, transaction_type='spend', amount=1,
            description='Learned Tamil from Thirumurugan R', session_label='Tamil Language – 1hr')
        CreditTransaction.objects.create(user=gk, transaction_type='earn', amount=1,
            description='Taught Figma to Rohithganesh S', session_label='UI Design – 1hr')
        CreditTransaction.objects.create(user=gk, transaction_type='spend', amount=1,
            description='Learned Python from Rohithganesh S', session_label='Python – 1hr')
        CreditTransaction.objects.create(user=gk, transaction_type='earn', amount=2,
            description='Taught React to Thirumurugan R', session_label='React – 2hr session')

        self.stdout.write('Creating verification submissions...')
        VerificationSubmission.objects.create(submitter=rs, skill='Python',
            artifact_link='https://github.com/rohith/python-showcase',
            description='Full data pipeline with pandas, sklearn and REST API.', status='pending')
        VerificationSubmission.objects.create(submitter=pk, skill='Node.js',
            artifact_link='https://github.com/pavan/nodejs-api',
            description='REST API with JWT auth, Docker deployment.', status='approved')

        self.stdout.write(self.style.SUCCESS('✅ Database seeded successfully!'))
        self.stdout.write('Login with: gk@peercraft.in / pass123')
