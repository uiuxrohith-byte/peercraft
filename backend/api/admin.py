from django.contrib import admin
from .models import User, SkillListing, Session, CreditTransaction, VerificationSubmission

admin.site.register(User)
admin.site.register(SkillListing)
admin.site.register(Session)
admin.site.register(CreditTransaction)
admin.site.register(VerificationSubmission)
