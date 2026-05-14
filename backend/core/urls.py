"""
CTMS URL routing for the core app.
"""
from django.urls import path, include
from rest_framework.routers import DefaultRouter
from . import views

router = DefaultRouter()
router.register(r'users', views.UserViewSet)
router.register(r'departments', views.DepartmentViewSet)
router.register(r'classrooms', views.ClassRoomViewSet)
router.register(r'subjects', views.SubjectViewSet)
router.register(r'teachers', views.TeacherViewSet)
router.register(r'students', views.StudentViewSet)
router.register(r'attendance', views.AttendanceViewSet)
router.register(r'marks', views.MarksViewSet)
router.register(r'timetable', views.TimetableViewSet)
router.register(r'notifications', views.NotificationViewSet)

urlpatterns = [
    # Auth endpoints
    path('auth/login/', views.login_view, name='login'),
    path('auth/register/', views.register_view, name='register'),
    path('auth/me/', views.me_view, name='me'),
    # Dashboard
    path('dashboard/stats/', views.dashboard_stats_view, name='dashboard-stats'),
    # Exports
    path('export/attendance/', views.export_attendance, name='export-attendance'),
    path('export/marks/', views.export_marks, name='export-marks'),
    # Imports
    path('import/attendance/', views.import_attendance, name='import-attendance'),
    path('import/marks/', views.import_marks, name='import-marks'),
    # Router URLs
    path('', include(router.urls)),
]
