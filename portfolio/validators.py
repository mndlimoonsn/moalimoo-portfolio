"""Validators for user-managed project images."""
from io import BytesIO
import warnings

from django.core.exceptions import ValidationError
from PIL import Image, UnidentifiedImageError

MAX_IMAGE_BYTES = 8 * 1024 * 1024
ALLOWED_IMAGE_FORMATS = {"JPEG", "PNG", "WEBP", "GIF"}


def validate_portfolio_image(upload):
    if upload.size > MAX_IMAGE_BYTES:
        raise ValidationError("Images must be 8 MB or smaller.")
    try:
        with warnings.catch_warnings():
            warnings.simplefilter("error", Image.DecompressionBombWarning)
            image = Image.open(BytesIO(upload.read()))
            if image.format not in ALLOWED_IMAGE_FORMATS:
                raise ValidationError("Use a JPEG, PNG, WebP, or GIF image.")
            if image.width * image.height > 40_000_000:
                raise ValidationError("Images must be 40 megapixels or smaller.")
            image.verify()
    except (UnidentifiedImageError, OSError, Image.DecompressionBombError, Image.DecompressionBombWarning):
        raise ValidationError("The uploaded file is not a valid image.")
    finally:
        upload.seek(0)
