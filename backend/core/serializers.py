"""
CTMS Serializers - All model serializers for the REST API.
"""
from rest_framework import serializers
from django.contrib.auth import authenticate
from .models import (
    User, Department, ClassRoom, Subject, Teacher, Student,
    Parent, Attendance, Marks, TimetableSlot, Notification, NotificationRead
)


class UserSerializer(serializers.ModelSerializer):
    """Serializer for User model."""
    full_name = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = ['id', 'username', 'email', 'first_name', 'last_name', 'full_name',
                  'role', 'phone', 'avatar', 'is_active', 'created_at']
        read_only_fields = ['id', 'created_at']

    def get_full_name(self, obj):
        return obj.get_full_name() or obj.username


class UserCreateSerializer(serializers.ModelSerializer):
    """Serializer for creating users."""
    password = serializers.CharField(write_only=True, min_length=6)

    class Meta:
        model = User
        fields = ['id', 'username', 'email', 'password', 'first_name', 'last_name',
                  'role', 'phone']

    def create(self, validated_data):
        password = validated_data.pop('password')
        user = User(**validated_data)
        user.set_password(password)
        user.save()
        return user


class LoginSerializer(serializers.Serializer):
    """Serializer for login endpoint."""
    username = serializers.CharField()
    password = serializers.CharField()

    def validate(self, data):
        user = authenticate(username=data['username'], password=data['password'])
        if user is None:
            raise serializers.ValidationError('Invalid credentials')
        if not user.is_active:
            raise serializers.ValidationError('Account is disabled')
        data['user'] = user
        return data


class DepartmentSerializer(serializers.ModelSerializer):
    class Meta:
        model = Department
        fields = '__all__'


class ClassRoomSerializer(serializers.ModelSerializer):
    department_name = serializers.CharField(source='department.name', read_only=True)
    class_teacher_name = serializers.CharField(source='class_teacher.get_full_name', read_only=True)
    student_count = serializers.SerializerMethodField()

    class Meta:
        model = ClassRoom
        fields = '__all__'

    def get_student_count(self, obj):
        return obj.students.count()


class SubjectSerializer(serializers.ModelSerializer):
    department_name = serializers.CharField(source='department.name', read_only=True)

    class Meta:
        model = Subject
        fields = '__all__'


class TeacherSerializer(serializers.ModelSerializer):
    user = UserSerializer(read_only=True)
    department_name = serializers.CharField(source='department.name', read_only=True)
    subjects_list = SubjectSerializer(source='subjects', many=True, read_only=True)

    class Meta:
        model = Teacher
        fields = '__all__'


class TeacherCreateSerializer(serializers.ModelSerializer):
    user_data = UserCreateSerializer()

    class Meta:
        model = Teacher
        fields = ['user_data', 'employee_id', 'department', 'designation',
                  'qualification', 'subjects', 'joining_date']

    def create(self, validated_data):
        user_data = validated_data.pop('user_data')
        user_data['role'] = 'teacher'
        subjects = validated_data.pop('subjects', [])
        user = UserCreateSerializer().create(user_data)
        teacher = Teacher.objects.create(user=user, **validated_data)
        teacher.subjects.set(subjects)
        return teacher


class StudentSerializer(serializers.ModelSerializer):
    user = UserSerializer(read_only=True)
    department_name = serializers.CharField(source='department.name', read_only=True)
    classroom_name = serializers.CharField(source='classroom.name', read_only=True)
    attendance_percentage = serializers.SerializerMethodField()

    class Meta:
        model = Student
        fields = '__all__'

    def get_attendance_percentage(self, obj):
        total = obj.attendance_records.count()
        if total == 0:
            return 0
        present = obj.attendance_records.filter(status__in=['present', 'late']).count()
        return round((present / total) * 100, 2)


class StudentCreateSerializer(serializers.ModelSerializer):
    user_data = UserCreateSerializer()

    class Meta:
        model = Student
        fields = ['user_data', 'roll_number', 'registration_number', 'department',
                  'classroom', 'semester', 'date_of_birth', 'address', 'admission_year']

    def create(self, validated_data):
        user_data = validated_data.pop('user_data')
        user_data['role'] = 'student'
        user = UserCreateSerializer().create(user_data)
        student = Student.objects.create(user=user, **validated_data)
        return student


class ParentSerializer(serializers.ModelSerializer):
    user = UserSerializer(read_only=True)
    student_info = StudentSerializer(source='student', read_only=True)

    class Meta:
        model = Parent
        fields = '__all__'


class AttendanceSerializer(serializers.ModelSerializer):
    student_name = serializers.CharField(source='student.user.get_full_name', read_only=True)
    student_roll = serializers.CharField(source='student.roll_number', read_only=True)
    subject_name = serializers.CharField(source='subject.name', read_only=True)
    subject_code = serializers.CharField(source='subject.code', read_only=True)

    class Meta:
        model = Attendance
        fields = '__all__'


class BulkAttendanceSerializer(serializers.Serializer):
    """Serializer for marking attendance for multiple students at once."""
    subject_id = serializers.IntegerField()
    date = serializers.DateField()
    records = serializers.ListField(
        child=serializers.DictField(
            child=serializers.CharField()
        )
    )

    def create(self, validated_data):
        records = validated_data['records']
        created = []
        for record in records:
            att, _ = Attendance.objects.update_or_create(
                student_id=record['student_id'],
                subject_id=validated_data['subject_id'],
                date=validated_data['date'],
                defaults={
                    'status': record['status'],
                    'marked_by': self.context['request'].user,
                    'remarks': record.get('remarks', '')
                }
            )
            created.append(att)
        return created


class MarksSerializer(serializers.ModelSerializer):
    student_name = serializers.CharField(source='student.user.get_full_name', read_only=True)
    student_roll = serializers.CharField(source='student.roll_number', read_only=True)
    subject_name = serializers.CharField(source='subject.name', read_only=True)
    subject_code = serializers.CharField(source='subject.code', read_only=True)
    percentage = serializers.ReadOnlyField()

    class Meta:
        model = Marks
        fields = '__all__'


class BulkMarksSerializer(serializers.Serializer):
    """Serializer for entering marks for multiple students at once."""
    subject_id = serializers.IntegerField()
    exam_type = serializers.CharField()
    max_marks = serializers.DecimalField(max_digits=5, decimal_places=2)
    records = serializers.ListField(
        child=serializers.DictField()
    )

    def create(self, validated_data):
        records = validated_data['records']
        created = []
        for record in records:
            mark, _ = Marks.objects.update_or_create(
                student_id=record['student_id'],
                subject_id=validated_data['subject_id'],
                exam_type=validated_data['exam_type'],
                defaults={
                    'marks_obtained': record['marks_obtained'],
                    'max_marks': validated_data['max_marks'],
                    'entered_by': self.context['request'].user,
                    'remarks': record.get('remarks', '')
                }
            )
            created.append(mark)
        return created


class TimetableSlotSerializer(serializers.ModelSerializer):
    subject_name = serializers.CharField(source='subject.name', read_only=True)
    subject_code = serializers.CharField(source='subject.code', read_only=True)
    teacher_name = serializers.SerializerMethodField()
    classroom_name = serializers.CharField(source='classroom.name', read_only=True)

    class Meta:
        model = TimetableSlot
        fields = '__all__'

    def get_teacher_name(self, obj):
        if obj.teacher:
            return obj.teacher.user.get_full_name()
        return None


class NotificationSerializer(serializers.ModelSerializer):
    sender_name = serializers.CharField(source='sender.get_full_name', read_only=True)
    is_read_by_user = serializers.SerializerMethodField()

    class Meta:
        model = Notification
        fields = '__all__'

    def get_is_read_by_user(self, obj):
        request = self.context.get('request')
        if request and request.user:
            return obj.reads.filter(user=request.user).exists()
        return False


class DashboardStatsSerializer(serializers.Serializer):
    """Serializer for dashboard statistics."""
    total_students = serializers.IntegerField()
    total_teachers = serializers.IntegerField()
    total_departments = serializers.IntegerField()
    total_classes = serializers.IntegerField()
    avg_attendance = serializers.FloatField()
    low_attendance_students = serializers.IntegerField()
    recent_notifications = NotificationSerializer(many=True)
    attendance_trend = serializers.ListField()
    marks_distribution = serializers.DictField()
