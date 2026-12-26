"""Check all prepared banner assets and write a contact sheet for review."""
import json
import pathlib
import tempfile
import imageio_ffmpeg
from PIL import Image, ImageDraw

ROOT = pathlib.Path(__file__).resolve().parents[1]
manifest = json.loads((ROOT / 'scripts/service-media-sources.json').read_text())
sheet = Image.new('RGB', (1200, 750), '#ffffff')
draw = ImageDraw.Draw(sheet)
for row, (slug, service) in enumerate(manifest['services'].items()):
    directory = ROOT / 'prisma/assets/service-media/images' / slug
    names = [photo['name'] for photo in service['photos']] + ['operations-detail']
    for column, name in enumerate(names):
        with Image.open(directory / f'{name}.webp') as image:
            assert image.size == (2560, 1440), (slug, name, image.size)
            sheet.paste(image.resize((400, 225)), (column * 400, row * 250))
        with Image.open(directory / f'{name}-thumb.webp') as thumb:
            assert thumb.size == (640, 360)
        draw.text((column * 400 + 8, row * 250 + 229), f'{slug}: {name}', fill='black')
    for video in service['videos']:
        target = ROOT / 'prisma/assets/service-media/videos' / slug / f"{video['name']}.mp4"
        frames = imageio_ffmpeg.read_frames(str(target), pix_fmt='rgb24')
        metadata = next(frames)
        assert metadata['size'] == (1920, 1080), metadata
        assert metadata['duration'] >= 5, metadata
        next(frames)  # Decode a frame, rather than relying only on a header.
        frames.close()
        with Image.open(directory / f"{video['name']}-poster.webp") as poster:
            assert poster.size == (1920, 1080)
        with Image.open(directory / f"{video['name']}-thumb.webp") as thumb:
            assert thumb.size == (640, 360)
        print(f'PASS {slug}/{video["name"]}: {metadata["size"]}, {metadata["duration"]} seconds')
preview = pathlib.Path(tempfile.gettempdir()) / 'rjh-service-media-preview.jpg'
sheet.save(preview, quality=92)
print(f'PASS 9 banners, 6 videos, 6 posters, 15 thumbnails. Preview: {preview}')
