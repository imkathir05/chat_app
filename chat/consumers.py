import json
from channels.generic.websocket import AsyncWebsocketConsumer
from channels.db import database_sync_to_async
from django.utils import timezone


class ChatConsumer(AsyncWebsocketConsumer):
    async def connect(self):
        self.conversation_id = self.scope["url_route"]["kwargs"]["conversation_id"]
        self.room_group_name = f"chat_{self.conversation_id}"
        self.user = self.scope["user"]

        # Verify user is a participant
        is_participant = await self.check_participant()
        if not is_participant:
            await self.close()
            return

        await self.channel_layer.group_add(self.room_group_name, self.channel_name)
        await self.accept()

        # Update online status
        await self.set_online(True)

    async def disconnect(self, close_code):
        await self.channel_layer.group_discard(self.room_group_name, self.channel_name)
        await self.set_online(False)

    async def receive(self, text_data):
        data = json.loads(text_data)
        msg_type = data.get("type", "message")

        if msg_type == "message":
            content = data.get("content", "").strip()
            if not content:
                return

            # Save to database
            message = await self.save_message(content)

            # Broadcast to the group
            await self.channel_layer.group_send(
                self.room_group_name,
                {
                    "type": "chat_message",
                    "id": message["id"],
                    "content": content,
                    "sender_id": self.user.id,
                    "sender_name": self.user.name or self.user.phone_number,
                    "sender_phone": self.user.phone_number,
                    "sender_avatar": self.user.avatar,
                    "timestamp": message["timestamp"],
                },
            )

        elif msg_type == "typing":
            await self.channel_layer.group_send(
                self.room_group_name,
                {
                    "type": "typing_event",
                    "sender_id": self.user.id,
                    "sender_name": self.user.name or self.user.phone_number,
                    "is_typing": data.get("is_typing", False),
                },
            )

    async def chat_message(self, event):
        await self.send(
            text_data=json.dumps(
                {
                    "type": "message",
                    "id": event["id"],
                    "content": event["content"],
                    "sender_id": event["sender_id"],
                    "sender_name": event["sender_name"],
                    "sender_phone": event["sender_phone"],
                    "sender_avatar": event["sender_avatar"],
                    "timestamp": event["timestamp"],
                }
            )
        )

    async def typing_event(self, event):
        if event["sender_id"] != self.user.id:
            await self.send(
                text_data=json.dumps(
                    {
                        "type": "typing",
                        "sender_id": event["sender_id"],
                        "sender_name": event["sender_name"],
                        "is_typing": event["is_typing"],
                    }
                )
            )

    @database_sync_to_async
    def check_participant(self):
        from .models import Conversation
        try:
            self.user.conversations.get(pk=self.conversation_id)
            return True
        except Conversation.DoesNotExist:
            return False

    @database_sync_to_async
    def save_message(self, content):
        from .models import Conversation, Message
        conv = self.user.conversations.get(pk=self.conversation_id)
        msg = Message.objects.create(
            conversation=conv,
            sender=self.user,
            content=content,
        )
        return {
            "id": msg.id,
            "timestamp": msg.timestamp.isoformat(),
        }

    @database_sync_to_async
    def set_online(self, status):
        from accounts.models import User
        User.objects.filter(pk=self.user.pk).update(is_online=status)
