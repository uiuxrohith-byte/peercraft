from django.db import models


class User(models.Model):
    name = models.CharField(max_length=100)
    initials = models.CharField(max_length=4)
    email = models.EmailField(unique=True)
    password = models.CharField(max_length=100)
    credits = models.IntegerField(default=10)
    skills_offer = models.JSONField(default=list)
    skills_want = models.JSONField(default=list)
    language = models.CharField(max_length=50, default='English')
    rating = models.FloatField(default=4.5)
    verified_badges = models.JSONField(default=list)
    color = models.CharField(max_length=30, default='av-purple')

    def __str__(self):
        return self.name


class SkillListing(models.Model):
    LEVEL_CHOICES = [('Beginner', 'Beginner'), ('Intermediate', 'Intermediate'), ('Expert', 'Expert')]
    CATEGORY_CHOICES = [('Tech', 'Tech'), ('Language', 'Language'), ('Music', 'Music'), ('Design', 'Design')]

    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='listings')
    name = models.CharField(max_length=200)
    skill = models.CharField(max_length=100)
    category = models.CharField(max_length=50, choices=CATEGORY_CHOICES)
    level = models.CharField(max_length=20, choices=LEVEL_CHOICES)
    credits_per_hour = models.IntegerField(default=1)
    rating = models.FloatField(default=4.5)
    sessions_count = models.IntegerField(default=0)
    tags = models.JSONField(default=list)
    availability = models.JSONField(default=list)
    description = models.TextField()
    is_verified = models.BooleanField(default=False)
    is_active = models.BooleanField(default=True)

    def __str__(self):
        return f"{self.name} by {self.user.name}"


class Session(models.Model):
    STATUS_CHOICES = [('pending', 'Pending'), ('upcoming', 'Upcoming'), ('live', 'Live'), ('completed', 'Completed'), ('cancelled', 'Cancelled')]

    listing = models.ForeignKey(SkillListing, on_delete=models.CASCADE)
    learner = models.ForeignKey(User, on_delete=models.CASCADE, related_name='sessions_as_learner')
    instructor = models.ForeignKey(User, on_delete=models.CASCADE, related_name='sessions_as_instructor')
    skill = models.CharField(max_length=100)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='upcoming')
    scheduled_time = models.CharField(max_length=100)
    duration_hours = models.IntegerField(default=1)
    credits = models.IntegerField(default=1)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.skill}: {self.learner.name} ← {self.instructor.name}"


class CreditTransaction(models.Model):
    TYPE_CHOICES = [('earn', 'Earn'), ('spend', 'Spend')]

    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='transactions')
    transaction_type = models.CharField(max_length=10, choices=TYPE_CHOICES)
    amount = models.IntegerField()
    description = models.CharField(max_length=255)
    session_label = models.CharField(max_length=255, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.user.name} {self.transaction_type} {self.amount}"


class VerificationSubmission(models.Model):
    STATUS_CHOICES = [('pending', 'Pending'), ('approved', 'Approved'), ('rejected', 'Rejected')]

    submitter = models.ForeignKey(User, on_delete=models.CASCADE, related_name='submissions')
    skill = models.CharField(max_length=100)
    artifact_link = models.URLField(blank=True)
    description = models.TextField()
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='pending')
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.submitter.name} - {self.skill} ({self.status})"
