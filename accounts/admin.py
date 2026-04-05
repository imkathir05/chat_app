from django.contrib import admin
from django.contrib.auth.admin import UserAdmin as BaseUserAdmin
from .models import User


@admin.register(User)
class UserAdmin(BaseUserAdmin):
    list_display = ["phone_number", "name", "is_online", "is_staff"]
    list_filter = ["is_staff", "is_online"]
    search_fields = ["phone_number", "name"]
    ordering = ["phone_number"]
    fieldsets = (
        (None, {"fields": ("phone_number", "password")}),
        ("Personal", {"fields": ("name", "avatar")}),
        ("Status", {"fields": ("is_online", "is_active", "is_staff", "is_superuser")}),
    )
    add_fieldsets = (
        (None, {"fields": ("phone_number", "name", "password1", "password2")}),
    )
    filter_horizontal = ("groups", "user_permissions")
