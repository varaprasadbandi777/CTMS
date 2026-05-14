"""
Seed script - Creates sample data for development.
Run: python manage.py shell < seed_data.py
"""
import os
import django
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')
django.setup()

from core.models import *
from datetime import date, time, timedelta
import random

print("🌱 Seeding database...")

# Create superuser/admin
admin_user, created = User.objects.get_or_create(
    username='admin',
    defaults={
        'email': 'admin@ctms.com',
        'first_name': 'System',
        'last_name': 'Admin',
        'role': 'admin',
        'is_staff': True,
        'is_superuser': True,
    }
)
if created:
    admin_user.set_password('admin123')
    admin_user.save()
    print("✅ Admin user created (admin/admin123)")

# Create departments
depts_data = [
    ('Computer Science & Engineering', 'CSE'),
    ('Electronics & Communication', 'ECE'),
    ('Mechanical Engineering', 'ME'),
    ('Civil Engineering', 'CE'),
]
departments = []
for name, code in depts_data:
    dept, _ = Department.objects.get_or_create(name=name, defaults={'code': code})
    departments.append(dept)
print(f"✅ {len(departments)} departments created")

# Create subjects
subjects_data = [
    ('Data Structures', 'CS201', 0, 3, 3, False),
    ('Operating Systems', 'CS301', 0, 4, 3, False),
    ('Database Systems', 'CS302', 0, 4, 4, False),
    ('Computer Networks', 'CS401', 0, 5, 3, False),
    ('Machine Learning', 'CS501', 0, 6, 4, False),
    ('DS Lab', 'CS211', 0, 3, 2, True),
    ('Digital Electronics', 'EC201', 1, 3, 3, False),
    ('Signal Processing', 'EC301', 1, 4, 3, False),
]
subjects = []
for name, code, dept_idx, sem, credits, is_lab in subjects_data:
    subj, _ = Subject.objects.get_or_create(
        code=code,
        defaults={
            'name': name, 'department': departments[dept_idx],
            'semester': sem, 'credits': credits, 'is_lab': is_lab,
        }
    )
    subjects.append(subj)
print(f"✅ {len(subjects)} subjects created")

# Create classrooms
classrooms = []
for dept in departments[:2]:
    for sem in [3, 4, 5, 6]:
        cr, _ = ClassRoom.objects.get_or_create(
            department=dept, semester=sem, section='A', academic_year='2025-2026',
            defaults={'name': f'{dept.code} Sem-{sem} Sec-A'}
        )
        classrooms.append(cr)
print(f"✅ {len(classrooms)} classrooms created")

# Create teachers
teachers_data = [
    ('john.doe', 'John', 'Doe', 'EMP001', 0, 'Professor'),
    ('jane.smith', 'Jane', 'Smith', 'EMP002', 0, 'Associate Professor'),
    ('raj.kumar', 'Raj', 'Kumar', 'EMP003', 1, 'Assistant Professor'),
    ('priya.patel', 'Priya', 'Patel', 'EMP004', 1, 'Professor'),
]
teachers = []
for uname, fname, lname, emp_id, dept_idx, desig in teachers_data:
    user, created = User.objects.get_or_create(
        username=uname,
        defaults={
            'email': f'{uname}@ctms.com', 'first_name': fname,
            'last_name': lname, 'role': 'teacher',
        }
    )
    if created:
        user.set_password('teacher123')
        user.save()
    teacher, _ = Teacher.objects.get_or_create(
        user=user,
        defaults={
            'employee_id': emp_id,
            'department': departments[dept_idx],
            'designation': desig,
        }
    )
    teachers.append(teacher)

# Assign class teachers
for i, cr in enumerate(classrooms):
    cr.class_teacher = teachers[i % len(teachers)].user
    cr.save()
print(f"✅ {len(teachers)} teachers created")

# Create students
students = []
for i in range(1, 21):
    dept_idx = 0 if i <= 10 else 1
    cr_idx = (i - 1) % len(classrooms)
    uname = f'student{i:02d}'
    user, created = User.objects.get_or_create(
        username=uname,
        defaults={
            'email': f'{uname}@ctms.com',
            'first_name': f'Student',
            'last_name': f'{i:02d}',
            'role': 'student',
        }
    )
    if created:
        user.set_password('student123')
        user.save()
    student, _ = Student.objects.get_or_create(
        user=user,
        defaults={
            'roll_number': f'{departments[dept_idx].code}{i:03d}',
            'registration_number': f'REG2025{i:04d}',
            'department': departments[dept_idx],
            'classroom': classrooms[cr_idx],
            'semester': classrooms[cr_idx].semester,
            'admission_year': 2023,
        }
    )
    students.append(student)
print(f"✅ {len(students)} students created")

# Create parents for first 5 students
for i, student in enumerate(students[:5]):
    uname = f'parent{i+1:02d}'
    user, created = User.objects.get_or_create(
        username=uname,
        defaults={
            'email': f'{uname}@ctms.com',
            'first_name': f'Parent',
            'last_name': f'{i+1:02d}',
            'role': 'parent',
        }
    )
    if created:
        user.set_password('parent123')
        user.save()
    Parent.objects.get_or_create(user=user, defaults={'student': student})
print("✅ 5 parent accounts created")

# Create attendance records (last 30 days)
att_count = 0
for student in students[:10]:
    for subj in subjects[:4]:
        for d in range(30):
            dt = date.today() - timedelta(days=d)
            if dt.weekday() < 6:  # Mon-Sat
                stat = random.choices(
                    ['present', 'absent', 'late'],
                    weights=[75, 15, 10]
                )[0]
                Attendance.objects.get_or_create(
                    student=student, subject=subj, date=dt,
                    defaults={'status': stat, 'marked_by': admin_user}
                )
                att_count += 1
print(f"✅ {att_count} attendance records created")

# Create marks
marks_count = 0
for student in students[:10]:
    for subj in subjects[:4]:
        for exam in ['internal_1', 'internal_2', 'assignment']:
            max_m = 40 if exam != 'assignment' else 20
            obtained = round(random.uniform(max_m * 0.4, max_m), 2)
            Marks.objects.get_or_create(
                student=student, subject=subj, exam_type=exam,
                defaults={
                    'marks_obtained': obtained,
                    'max_marks': max_m,
                    'entered_by': admin_user,
                }
            )
            marks_count += 1
print(f"✅ {marks_count} marks records created")

# Create timetable
days = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday']
times_list = [
    (time(9, 0), time(10, 0)),
    (time(10, 0), time(11, 0)),
    (time(11, 15), time(12, 15)),
    (time(13, 0), time(14, 0)),
    (time(14, 0), time(15, 0)),
]
tt_count = 0
for cr in classrooms[:4]:
    for day in days:
        for j, (st, et) in enumerate(times_list):
            subj = subjects[j % len(subjects)]
            teacher = teachers[j % len(teachers)]
            TimetableSlot.objects.get_or_create(
                classroom=cr, day=day, start_time=st,
                defaults={
                    'subject': subj, 'teacher': teacher,
                    'end_time': et, 'room_number': f'R{100 + j}',
                }
            )
            tt_count += 1
print(f"✅ {tt_count} timetable slots created")

# Create notifications
notifs = [
    ('Welcome to CTMS', 'System is now live!', 'announcement', 'medium'),
    ('Mid-Semester Exams', 'Exams start from next week.', 'general', 'high'),
    ('Low Attendance Warning', 'Some students have < 75% attendance.', 'attendance', 'urgent'),
]
for title, msg, ntype, prio in notifs:
    Notification.objects.get_or_create(
        title=title,
        defaults={
            'message': msg, 'sender': admin_user,
            'notification_type': ntype, 'priority': prio,
            'target_role': '',
        }
    )
print("✅ Notifications created")

print("\n🎉 Seed data complete!")
print("Login credentials:")
print("  Admin:   admin / admin123")
print("  Teacher: john.doe / teacher123")
print("  Student: student01 / student123")
print("  Parent:  parent01 / parent123")
