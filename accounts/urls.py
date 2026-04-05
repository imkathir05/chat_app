from django.urls import path
from .views import RegisterView, LoginView, SearchUserView, MeView

urlpatterns = [
    path("register/", RegisterView.as_view(), name="register"),
    path("login/", LoginView.as_view(), name="login"),
    path("search/", SearchUserView.as_view(), name="search-user"),
    path("me/", MeView.as_view(), name="me"),
]
