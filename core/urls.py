from django.urls import path

from . import views

urlpatterns = [
    path("", views.home, name="home"),
    path("projects/", views.projects, name="projects"),
    path("about/", views.about, name="about"),
    path("contact/", views.contact_page, name="contact"),
    path("api/contact/", views.contact, name="contact_api"),
]
