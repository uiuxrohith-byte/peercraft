from django.urls import path
from . import views

urlpatterns = [
    path('login/', views.login),
    path('register/', views.register),
    path('listings/', views.listings),
    path('match/', views.match),
    path('sessions/', views.sessions),
    path('sessions/book/', views.book_session),
    path('sessions/end/', views.end_session),
    path('wallet/', views.wallet),
    path('verify/', views.verifications),
    path('verify/submit/', views.submit_verification),
    path('verify/approve/', views.approve_verification),
    path('analytics/', views.analytics),
]
