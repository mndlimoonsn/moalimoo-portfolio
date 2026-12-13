"""Remove replaced and deleted project images from media storage."""
from django.db.models.signals import post_delete, post_save, pre_save
from django.dispatch import receiver

from .models import Project, ProjectImage


def remember_image(sender, instance, image_field):
    instance._previous_image_name = None
    if not instance.pk:
        return
    instance._previous_image_name = sender.objects.filter(pk=instance.pk).values_list(image_field, flat=True).first()


def remove_replaced_image(instance, image_field):
    previous_name = getattr(instance, "_previous_image_name", None)
    current_field = getattr(instance, image_field)
    if previous_name and previous_name != current_field.name:
        current_field.storage.delete(previous_name)


@receiver(pre_save, sender=Project)
def remember_project_cover(sender, instance, **kwargs):
    remember_image(sender, instance, "cover_image")


@receiver(post_save, sender=Project)
def clean_replaced_project_cover(sender, instance, **kwargs):
    remove_replaced_image(instance, "cover_image")


@receiver(pre_save, sender=ProjectImage)
def remember_project_screenshot(sender, instance, **kwargs):
    remember_image(sender, instance, "image")


@receiver(post_save, sender=ProjectImage)
def clean_replaced_project_screenshot(sender, instance, **kwargs):
    remove_replaced_image(instance, "image")


@receiver(post_delete, sender=Project)
def delete_project_cover(sender, instance, **kwargs):
    if instance.cover_image.name:
        instance.cover_image.storage.delete(instance.cover_image.name)


@receiver(post_delete, sender=ProjectImage)
def delete_project_screenshot(sender, instance, **kwargs):
    if instance.image.name:
        instance.image.storage.delete(instance.image.name)
