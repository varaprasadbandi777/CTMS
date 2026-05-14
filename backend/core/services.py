"""
CTMS Services - Business logic layer.
"""
from django.db.models import Count, Avg, Q
from .models import Student, Attendance, Marks, Notification, NotificationRead


def calculate_attendance_percentage(student_id, subject_id=None):
    """Calculate attendance percentage for a student."""
    qs = Attendance.objects.filter(student_id=student_id)
    if subject_id:
        qs = qs.filter(subject_id=subject_id)
    total = qs.count()
    if total == 0:
        return 0
    present = qs.filter(status__in=['present', 'late']).count()
    return round((present / total) * 100, 2)


def calculate_gpa(student_id):
    """Calculate GPA for a student based on marks."""
    marks = Marks.objects.filter(student_id=student_id)
    if not marks.exists():
        return 0.0
    
    subject_grades = {}
    for mark in marks:
        key = mark.subject_id
        if key not in subject_grades:
            subject_grades[key] = {'total': 0, 'max': 0, 'credits': mark.subject.credits}
        subject_grades[key]['total'] += float(mark.marks_obtained)
        subject_grades[key]['max'] += float(mark.max_marks)
    
    total_points = 0
    total_credits = 0
    for data in subject_grades.values():
        if data['max'] > 0:
            pct = (data['total'] / data['max']) * 100
            gp = percentage_to_grade_point(pct)
            total_points += gp * data['credits']
            total_credits += data['credits']
    
    if total_credits == 0:
        return 0.0
    return round(total_points / total_credits, 2)


def percentage_to_grade_point(pct):
    """Convert percentage to grade point (10-point scale)."""
    if pct >= 90: return 10.0
    elif pct >= 80: return 9.0
    elif pct >= 70: return 8.0
    elif pct >= 60: return 7.0
    elif pct >= 50: return 6.0
    elif pct >= 40: return 5.0
    else: return 0.0


def get_low_attendance_students(threshold=75):
    """Get students with attendance below threshold."""
    students = Student.objects.all()
    low_att = []
    for s in students:
        pct = calculate_attendance_percentage(s.id)
        if pct < threshold and pct > 0:
            low_att.append({'student': s, 'percentage': pct})
    return low_att


def create_low_attendance_alert(student, percentage, sender):
    """Create a notification for low attendance."""
    notif = Notification.objects.create(
        title=f'Low Attendance Alert: {student.user.get_full_name()}',
        message=f'{student.user.get_full_name()} ({student.roll_number}) has {percentage}% attendance.',
        sender=sender,
        notification_type='attendance',
        priority='high',
    )
    notif.recipients.add(student.user)
    # Also notify parents
    for parent in student.parents.all():
        notif.recipients.add(parent.user)
    return notif


def get_dashboard_stats():
    """Get statistics for admin dashboard."""
    from .models import Teacher, Department, ClassRoom
    total_students = Student.objects.count()
    total_teachers = Teacher.objects.count()
    total_departments = Department.objects.count()
    total_classes = ClassRoom.objects.count()
    
    low_att = get_low_attendance_students()
    recent_notifs = Notification.objects.all()[:5]
    
    return {
        'total_students': total_students,
        'total_teachers': total_teachers,
        'total_departments': total_departments,
        'total_classes': total_classes,
        'avg_attendance': 0,
        'low_attendance_students': len(low_att),
        'recent_notifications': recent_notifs,
        'attendance_trend': [],
        'marks_distribution': {},
    }
