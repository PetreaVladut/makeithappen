from django.contrib.auth import authenticate
from rest_framework import serializers
from django.contrib.auth.models import User
from authmain.models import UserProfile

# Pentru GET /me sau orice read-only user data
class UserSerializer(serializers.ModelSerializer):
    role = serializers.SerializerMethodField()
    faculty = serializers.SerializerMethodField()
    university = serializers.SerializerMethodField()
    cv_url = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = ['id', 'username', 'email', 'first_name', 'last_name', 'role', 'faculty', 'university', 'cv_url']

    def get_role(self, obj):
        return obj.profile.role if hasattr(obj, 'profile') else None

    def get_faculty(self, obj):
        return obj.profile.faculty if hasattr(obj, 'profile') else None

    def get_university(self, obj):
        return obj.profile.university if hasattr(obj, 'profile') else None
    
    def get_cv_url(self, obj):
        if hasattr(obj, 'profile') and obj.profile.cv:
            return obj.profile.cv.url
        return None


# Pentru POST /register
class CreateUserSerializer(serializers.ModelSerializer):
    role = serializers.ChoiceField(choices=UserProfile.ROLE_CHOICES)
    first_name = serializers.CharField(max_length=30)
    last_name = serializers.CharField(max_length=30)
    confirm_password = serializers.CharField(write_only=True)
    faculty = serializers.CharField(max_length=100, required=False, allow_blank=True)
    university = serializers.CharField(max_length=100, required=False, allow_blank=True)

    class Meta:
        model = User
        fields = ['username', 'email', 'password', 'confirm_password', 'role', 'first_name', 'last_name', 'faculty', 'university']
        extra_kwargs = {'password': {'write_only': True}}

    def validate(self, data):
        if data.get('password') != data.get('confirm_password'):
            raise serializers.ValidationError({"confirm_password": "Passwords do not match."})
        return data

    def validate_role(self, value):
        if value == 'admin':
            raise serializers.ValidationError("You cannot register with admin role.")
        return value

    def validate_email(self, value):
        # Verifică dacă emailul există deja în baza de date
        if User.objects.filter(email=value).exists():
            raise serializers.ValidationError("This email is already in use.")
        return value

    def create(self, validated_data):
        role = validated_data.pop('role')
        faculty = validated_data.pop('faculty', '')
        university = validated_data.pop('university', '')
        validated_data.pop('confirm_password', None)  # ✅ Remove confirm_password

        user = User.objects.create_user(**validated_data)
        user.profile.role = role
        user.profile.faculty = faculty
        user.profile.university = university
        user.profile.save()
        return user

    def validate_username(self, value):
        if User.objects.filter(username=value).exists():
            raise serializers.ValidationError("This username is already taken.")
        return value


# Pentru POST /login
class LoginSerializer(serializers.Serializer):
    username = serializers.CharField()
    password = serializers.CharField(write_only=True)

    def validate(self, data):
        user = authenticate(**data)
        if user and user.is_active:
            return user
        raise serializers.ValidationError("Invalid credentials")