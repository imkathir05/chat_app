from django.contrib import admin
from .models import Conversation, Message


@admin.register(Conversation)
class ConversationAdmin(admin.ModelAdmin):
    list_display = ["id", "get_participants", "created_at"]

    def get_participants(self, obj):
        return ", ".join([p.phone_number for p in obj.participants.all()])
    get_participants.short_description = "Participants"


@admin.register(Message)
class MessageAdmin(admin.ModelAdmin):
    list_display = ["id", "conversation", "sender", "content", "timestamp", "is_read"]
    list_filter = ["is_read"]
    search_fields = ["content", "sender__phone_number"]
