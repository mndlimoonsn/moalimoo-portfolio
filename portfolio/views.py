from django.shortcuts import render

from .models import Project, SiteProfile, Skill


def home(request):
    profile = SiteProfile.objects.first() or SiteProfile(
        name="Your Name",
        role="Software developer",
        intro="I build thoughtful, reliable digital experiences.",
        about="I enjoy turning practical problems into clear, useful software. This space is where I’ll share what I’m learning, how I work, and the projects I’m building.",
    )
    skills = Skill.objects.all()
    projects = Project.objects.filter(status=Project.Status.PUBLISHED).prefetch_related("screenshots")
    return render(request, "portfolio/home.html", {"profile": profile, "skills": skills, "projects": projects})
