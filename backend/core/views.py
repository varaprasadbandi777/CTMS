"""
CTMS Views - API ViewSets and Views.
"""
from rest_framework import viewsets, status, generics
from rest_framework.decorators import api_view, permission_classes, action
from rest_framework.response import Response
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework_simplejwt.tokens import RefreshToken
from django.http import HttpResponse
from django.db.models import Count, Avg, Q
from datetime import date, timedelta
import json

from .models import (
    User, Department, ClassRoom, Subject, Teacher, Student,
    Parent, Attendance, Marks, TimetableSlot, Notification, NotificationRead
)
from .serializers import (
    UserSerializer, UserCreateSerializer, LoginSerializer,
    DepartmentSerializer, ClassRoomSerializer, SubjectSerializer,
    TeacherSerializer, TeacherCreateSerializer,
    StudentSerializer, StudentCreateSerializer,
    ParentSerializer, AttendanceSerializer, BulkAttendanceSerializer,
    MarksSerializer, BulkMarksSerializer,
    TimetableSlotSerializer, NotificationSerializer
)
from .permissions import IsAdmin, IsAdminOrTeacher, IsAdminOrReadOnly, CanViewStudentData
from .services import (
    calculate_attendance_percentage, calculate_gpa,
    get_low_attendance_students, get_dashboard_stats
)


# ─── Authentication ───────────────────────────────────────────────

@api_view(['POST'])
@permission_classes([AllowAny])
def login_view(request):
    """Login and return JWT tokens."""
    serializer = LoginSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    user = serializer.validated_data['user']
    refresh = RefreshToken.for_user(user)
    return Response({
        'access': str(refresh.access_token),
        'refresh': str(refresh),
        'user': UserSerializer(user).data
    })


@api_view(['POST'])
@permission_classes([AllowAny])
def register_view(request):
    """Register a new user."""
    serializer = UserCreateSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    user = serializer.save()
    refresh = RefreshToken.for_user(user)
    return Response({
        'access': str(refresh.access_token),
        'refresh': str(refresh),
        'user': UserSerializer(user).data
    }, status=status.HTTP_201_CREATED)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def me_view(request):
    """Get current user profile."""
    user = request.user
    data = UserSerializer(user).data
    # Add role-specific profile info
    if user.role == 'teacher' and hasattr(user, 'teacher_profile'):
        data['profile'] = TeacherSerializer(user.teacher_profile).data
    elif user.role == 'student' and hasattr(user, 'student_profile'):
        data['profile'] = StudentSerializer(user.student_profile).data
    elif user.role == 'parent' and hasattr(user, 'parent_profile'):
        data['profile'] = ParentSerializer(user.parent_profile).data
    return Response(data)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def dashboard_stats_view(request):
    """Get dashboard statistics."""
    stats = get_dashboard_stats()
    return Response({
        'total_students': stats['total_students'],
        'total_teachers': stats['total_teachers'],
        'total_departments': stats['total_departments'],
        'total_classes': stats['total_classes'],
        'avg_attendance': stats['avg_attendance'],
        'low_attendance_students': stats['low_attendance_students'],
    })


# ─── Department ViewSet ──────────────────────────────────────────

class DepartmentViewSet(viewsets.ModelViewSet):
    queryset = Department.objects.all()
    serializer_class = DepartmentSerializer
    permission_classes = [IsAdminOrReadOnly]


# ─── ClassRoom ViewSet ───────────────────────────────────────────

class ClassRoomViewSet(viewsets.ModelViewSet):
    queryset = ClassRoom.objects.select_related('department', 'class_teacher').all()
    serializer_class = ClassRoomSerializer
    permission_classes = [IsAdminOrReadOnly]

    def get_queryset(self):
        qs = super().get_queryset()
        dept = self.request.query_params.get('department')
        sem = self.request.query_params.get('semester')
        if dept:
            qs = qs.filter(department_id=dept)
        if sem:
            qs = qs.filter(semester=sem)
        return qs


# ─── Subject ViewSet ─────────────────────────────────────────────

class SubjectViewSet(viewsets.ModelViewSet):
    queryset = Subject.objects.select_related('department').all()
    serializer_class = SubjectSerializer
    permission_classes = [IsAdminOrReadOnly]

    def get_queryset(self):
        qs = super().get_queryset()
        dept = self.request.query_params.get('department')
        sem = self.request.query_params.get('semester')
        if dept:
            qs = qs.filter(department_id=dept)
        if sem:
            qs = qs.filter(semester=sem)
        return qs


# ─── Teacher ViewSet ─────────────────────────────────────────────

class TeacherViewSet(viewsets.ModelViewSet):
    queryset = Teacher.objects.select_related('user', 'department').all()
    permission_classes = [IsAdminOrReadOnly]

    def get_serializer_class(self):
        if self.action == 'create':
            return TeacherCreateSerializer
        return TeacherSerializer


# ─── Student ViewSet ─────────────────────────────────────────────

class StudentViewSet(viewsets.ModelViewSet):
    queryset = Student.objects.select_related('user', 'department', 'classroom').all()
    permission_classes = [IsAuthenticated]

    def get_serializer_class(self):
        if self.action == 'create':
            return StudentCreateSerializer
        return StudentSerializer

    def get_queryset(self):
        qs = super().get_queryset()
        user = self.request.user
        if user.role == 'student':
            qs = qs.filter(user=user)
        elif user.role == 'parent':
            try:
                qs = qs.filter(id=user.parent_profile.student_id)
            except Exception:
                qs = qs.none()
        elif user.role == 'teacher':
            teacher_classes = user.managed_classes.all()
            qs = qs.filter(classroom__in=teacher_classes)
        dept = self.request.query_params.get('department')
        cls = self.request.query_params.get('classroom')
        if dept:
            qs = qs.filter(department_id=dept)
        if cls:
            qs = qs.filter(classroom_id=cls)
        return qs

    @action(detail=True, methods=['get'])
    def report(self, request, pk=None):
        """Get student report with attendance and marks."""
        student = self.get_object()
        att_pct = calculate_attendance_percentage(student.id)
        gpa = calculate_gpa(student.id)
        marks = Marks.objects.filter(student=student)
        attendance = Attendance.objects.filter(student=student)
        return Response({
            'student': StudentSerializer(student).data,
            'attendance_percentage': att_pct,
            'gpa': gpa,
            'marks': MarksSerializer(marks, many=True).data,
            'attendance': AttendanceSerializer(attendance[:30], many=True).data,
        })


# ─── Attendance ViewSet ──────────────────────────────────────────

class AttendanceViewSet(viewsets.ModelViewSet):
    queryset = Attendance.objects.select_related('student', 'subject').all()
    serializer_class = AttendanceSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        qs = super().get_queryset()
        user = self.request.user
        if user.role == 'student':
            qs = qs.filter(student__user=user)
        elif user.role == 'parent':
            try:
                qs = qs.filter(student=user.parent_profile.student)
            except Exception:
                qs = qs.none()
        subj = self.request.query_params.get('subject')
        dt = self.request.query_params.get('date')
        cls = self.request.query_params.get('classroom')
        if subj:
            qs = qs.filter(subject_id=subj)
        if dt:
            qs = qs.filter(date=dt)
        if cls:
            qs = qs.filter(student__classroom_id=cls)
        return qs

    @action(detail=False, methods=['post'])
    def bulk_mark(self, request):
        """Mark attendance for multiple students."""
        serializer = BulkAttendanceSerializer(data=request.data, context={'request': request})
        serializer.is_valid(raise_exception=True)
        records = serializer.save()
        return Response({'message': f'Attendance marked for {len(records)} students'})

    @action(detail=False, methods=['get'])
    def summary(self, request):
        """Get attendance summary."""
        student_id = request.query_params.get('student_id')
        subject_id = request.query_params.get('subject_id')
        if student_id:
            pct = calculate_attendance_percentage(student_id, subject_id)
            return Response({'attendance_percentage': pct})
        return Response({'error': 'student_id required'}, status=400)


# ─── Marks ViewSet ───────────────────────────────────────────────

class MarksViewSet(viewsets.ModelViewSet):
    queryset = Marks.objects.select_related('student', 'subject').all()
    serializer_class = MarksSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        qs = super().get_queryset()
        user = self.request.user
        if user.role == 'student':
            qs = qs.filter(student__user=user)
        elif user.role == 'parent':
            try:
                qs = qs.filter(student=user.parent_profile.student)
            except Exception:
                qs = qs.none()
        subj = self.request.query_params.get('subject')
        exam = self.request.query_params.get('exam_type')
        if subj:
            qs = qs.filter(subject_id=subj)
        if exam:
            qs = qs.filter(exam_type=exam)
        return qs

    @action(detail=False, methods=['post'])
    def bulk_entry(self, request):
        """Enter marks for multiple students."""
        serializer = BulkMarksSerializer(data=request.data, context={'request': request})
        serializer.is_valid(raise_exception=True)
        records = serializer.save()
        return Response({'message': f'Marks entered for {len(records)} students'})


# ─── Timetable ViewSet ───────────────────────────────────────────

class TimetableViewSet(viewsets.ModelViewSet):
    queryset = TimetableSlot.objects.select_related('classroom', 'subject', 'teacher').all()
    serializer_class = TimetableSlotSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        qs = super().get_queryset()
        cls = self.request.query_params.get('classroom')
        day = self.request.query_params.get('day')
        teacher = self.request.query_params.get('teacher')
        if cls:
            qs = qs.filter(classroom_id=cls)
        if day:
            qs = qs.filter(day=day)
        if teacher:
            qs = qs.filter(teacher_id=teacher)
        return qs


# ─── Notification ViewSet ────────────────────────────────────────

class NotificationViewSet(viewsets.ModelViewSet):
    queryset = Notification.objects.all()
    serializer_class = NotificationSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        qs = super().get_queryset()
        user = self.request.user
        if user.role not in ['admin', 'teacher']:
            qs = qs.filter(Q(recipients=user) | Q(target_role=user.role))
        return qs.distinct()

    def perform_create(self, serializer):
        serializer.save(sender=self.request.user)

    @action(detail=True, methods=['post'])
    def mark_read(self, request, pk=None):
        """Mark notification as read."""
        notification = self.get_object()
        NotificationRead.objects.get_or_create(notification=notification, user=request.user)
        return Response({'message': 'Marked as read'})

    @action(detail=False, methods=['get'])
    def unread_count(self, request):
        """Get count of unread notifications."""
        user = request.user
        notifs = self.get_queryset()
        read_ids = NotificationRead.objects.filter(user=user).values_list('notification_id', flat=True)
        unread = notifs.exclude(id__in=read_ids).count()
        return Response({'unread_count': unread})


# ─── User Management ─────────────────────────────────────────────

class UserViewSet(viewsets.ModelViewSet):
    queryset = User.objects.all()
    serializer_class = UserSerializer
    permission_classes = [IsAdmin]

    def get_queryset(self):
        qs = super().get_queryset()
        role = self.request.query_params.get('role')
        if role:
            qs = qs.filter(role=role)
        return qs


# ─── Export ───────────────────────────────────────────────────────

@api_view(['GET'])
@permission_classes([IsAdminOrTeacher])
def export_attendance(request):
    """Export attendance to Excel."""
    import openpyxl
    wb = openpyxl.Workbook()
    ws = wb.active
    ws.title = 'Attendance'
    ws.append(['Roll No', 'Student Name', 'Subject', 'Date', 'Status'])
    
    qs = Attendance.objects.select_related('student__user', 'subject').all()
    cls = request.query_params.get('classroom')
    if cls:
        qs = qs.filter(student__classroom_id=cls)
    
    for att in qs[:1000]:
        ws.append([
            att.student.roll_number,
            att.student.user.get_full_name(),
            att.subject.code,
            str(att.date),
            att.status,
        ])
    
    response = HttpResponse(content_type='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
    response['Content-Disposition'] = 'attachment; filename=attendance.xlsx'
    wb.save(response)
    return response


@api_view(['GET'])
@permission_classes([IsAdminOrTeacher])
def export_marks(request):
    """Export marks to Excel."""
    import openpyxl
    wb = openpyxl.Workbook()
    ws = wb.active
    ws.title = 'Marks'
    ws.append(['Roll No', 'Student Name', 'Subject', 'Exam Type', 'Marks', 'Max Marks', '%'])
    
    qs = Marks.objects.select_related('student__user', 'subject').all()
    subj = request.query_params.get('subject')
    if subj:
        qs = qs.filter(subject_id=subj)
    
    for m in qs[:1000]:
        ws.append([
            m.student.roll_number,
            m.student.user.get_full_name(),
            m.subject.code,
            m.exam_type,
            float(m.marks_obtained),
            float(m.max_marks),
            m.percentage,
        ])
    
    response = HttpResponse(content_type='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
    response['Content-Disposition'] = 'attachment; filename=marks.xlsx'
    wb.save(response)
    return response


# ─── Import ───────────────────────────────────────────────────────

@api_view(['POST'])
@permission_classes([IsAdminOrTeacher])
def import_attendance(request):
    """Import attendance from Excel file.
    Expected columns: Roll No, Subject Code, Date (YYYY-MM-DD), Status
    """
    import openpyxl
    file = request.FILES.get('file')
    if not file:
        return Response({'error': 'No file uploaded'}, status=400)

    try:
        wb = openpyxl.load_workbook(file)
        ws = wb.active
        rows = list(ws.iter_rows(min_row=2, values_only=True))
        created = 0
        errors = []
        for i, row in enumerate(rows, start=2):
            if len(row) < 4:
                continue
            roll_no, subj_code, att_date, att_status = row[0], row[1], row[2], row[3]
            try:
                student = Student.objects.get(roll_number=str(roll_no))
                subject = Subject.objects.get(code=str(subj_code))
                Attendance.objects.update_or_create(
                    student=student, subject=subject, date=str(att_date),
                    defaults={'status': str(att_status).lower(), 'marked_by': request.user}
                )
                created += 1
            except (Student.DoesNotExist, Subject.DoesNotExist) as e:
                errors.append(f'Row {i}: {str(e)}')
        return Response({
            'message': f'Imported {created} records',
            'errors': errors[:10]
        })
    except Exception as e:
        return Response({'error': str(e)}, status=400)


@api_view(['POST'])
@permission_classes([IsAdminOrTeacher])
def import_marks(request):
    """Import marks from Excel file.
    Expected columns: Roll No, Subject Code, Exam Type, Marks Obtained, Max Marks
    """
    import openpyxl
    file = request.FILES.get('file')
    if not file:
        return Response({'error': 'No file uploaded'}, status=400)

    try:
        wb = openpyxl.load_workbook(file)
        ws = wb.active
        rows = list(ws.iter_rows(min_row=2, values_only=True))
        created = 0
        errors = []
        for i, row in enumerate(rows, start=2):
            if len(row) < 5:
                continue
            roll_no, subj_code, exam_type, marks_obt, max_marks = row[0], row[1], row[2], row[3], row[4]
            try:
                student = Student.objects.get(roll_number=str(roll_no))
                subject = Subject.objects.get(code=str(subj_code))
                Marks.objects.update_or_create(
                    student=student, subject=subject, exam_type=str(exam_type),
                    defaults={
                        'marks_obtained': float(marks_obt),
                        'max_marks': float(max_marks),
                        'entered_by': request.user,
                    }
                )
                created += 1
            except (Student.DoesNotExist, Subject.DoesNotExist) as e:
                errors.append(f'Row {i}: {str(e)}')
        return Response({
            'message': f'Imported {created} records',
            'errors': errors[:10]
        })
    except Exception as e:
        return Response({'error': str(e)}, status=400)
