from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status, permissions
from accounts.models import User
from .models import Conversation, Message
from .serializers import ConversationSerializer, MessageSerializer


class ConversationListView(APIView):
    """List all conversations for the current user."""
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        convs = request.user.conversations.prefetch_related("participants", "messages").all()
        serializer = ConversationSerializer(convs, many=True, context={"request": request})
        return Response(serializer.data)


class StartConversationView(APIView):
    """Start or get a conversation with a user by their phone number."""
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        phone = request.data.get("phone_number", "").strip()
        if not phone:
            return Response({"error": "phone_number is required"}, status=400)
        if phone == request.user.phone_number:
            return Response({"error": "Cannot chat with yourself"}, status=400)
        try:
            other_user = User.objects.get(phone_number=phone)
        except User.DoesNotExist:
            return Response({"error": "No user with this phone number"}, status=404)

        conv, created = Conversation.get_or_create_between(request.user, other_user)
        return Response(
            ConversationSerializer(conv, context={"request": request}).data,
            status=status.HTTP_201_CREATED if created else status.HTTP_200_OK,
        )


class MessageListView(APIView):
    """Get all messages in a conversation and mark them as read."""
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request, conversation_id):
        try:
            conv = request.user.conversations.get(pk=conversation_id)
        except Conversation.DoesNotExist:
            return Response({"error": "Conversation not found"}, status=404)

        # Mark unread messages as read
        conv.messages.filter(is_read=False).exclude(sender=request.user).update(is_read=True)

        messages = conv.messages.select_related("sender").all()
        return Response(MessageSerializer(messages, many=True).data)
