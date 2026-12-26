"""Download licensed stock sources and build local service banner assets.

Requires Pillow and imageio-ffmpeg. Existing sources are cached in the OS temp
directory. Output files use a v2 directory, leaving old assets intact.
"""
import concurrent.futures
import hashlib
import io
import json
import pathlib
import subprocess
import tempfile
import urllib.request

import imageio_ffmpeg
from PIL import Image, ImageOps

ROOT = pathlib.Path(__file__).resolve().parents[1]
MANIFEST = json.loads((ROOT / 'scripts/service-media-sources.json').read_text())
CACHE = pathlib.Path(tempfile.gettempdir()) / 'rjh-service-media-sources'
CACHE.mkdir(exist_ok=True)
FFMPEG = imageio_ffmpeg.get_ffmpeg_exe()


def download(url, suffix):
    target = CACHE / (hashlib.sha256(url.encode()).hexdigest() + suffix)
    if not target.exists():
        request = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'})
        with urllib.request.urlopen(request, timeout=120) as response:
            data = response.read()
        temporary = target.with_suffix('.partial')
        temporary.write_bytes(data)
        temporary.replace(target)
    return target


def run(*args):
    result = subprocess.run([FFMPEG, '-hide_banner', '-loglevel', 'error', '-y', *map(str, args)], capture_output=True)
    if result.returncode:
        raise RuntimeError(result.stderr.decode(errors='replace'))


def image_outputs(image, directory, name):
    image = ImageOps.exif_transpose(image).convert('RGB')
    if image.width < 1920:
        raise ValueError(f'{name}: source too small: {image.size}')
    banner = ImageOps.fit(image, (2560, 1440), method=Image.Resampling.LANCZOS)
    banner.save(directory / f'{name}.webp', quality=90, method=6)
    banner.resize((640, 360), Image.Resampling.LANCZOS).save(directory / f'{name}-thumb.webp', quality=85)


def prepare(slug, service):
    images = ROOT / 'prisma/assets/service-media/images' / slug
    videos = ROOT / 'prisma/assets/service-media/videos' / slug
    images.mkdir(parents=True, exist_ok=True)
    videos.mkdir(parents=True, exist_ok=True)
    for photo in service['photos']:
        url = f"https://images.pexels.com/photos/{photo['id']}/pexels-photo-{photo['id']}.jpeg?auto=compress&cs=tinysrgb&w=3200"
        with Image.open(download(url, '.jpg')) as image:
            image_outputs(image, images, photo['name'])
    for index, video in enumerate(service['videos']):
        source = download(video['url'], '.mp4')
        target = videos / f"{video['name']}.mp4"
        outputs = [target, images / f"{video['name']}-poster.webp", images / f"{video['name']}-thumb.webp"]
        if index == 0:
            outputs += [images / 'operations-detail.webp', images / 'operations-detail-thumb.webp']
        if all(output.exists() for output in outputs):
            print(f'{slug}/{video["name"]}: existing prepared media retained', flush=True)
            continue
        start = video.get('start', 0)
        run('-ss', start, '-i', source, '-t', '12', '-an', '-vf', 'scale=1920:1080:force_original_aspect_ratio=increase,crop=1920:1080,setsar=1', '-r', '25', '-c:v', 'libx264', '-preset', 'fast', '-crf', '20', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', target)
        poster = images / f"{video['name']}-poster.webp"
        run('-ss', start + 1, '-i', source, '-frames:v', '1', '-vf', 'scale=1920:1080:force_original_aspect_ratio=increase,crop=1920:1080', '-quality', '90', poster)
        with Image.open(poster) as image:
            image.resize((640, 360), Image.Resampling.LANCZOS).save(images / f"{video['name']}-thumb.webp", quality=85)
        if index == 0:
            frame = subprocess.run([FFMPEG, '-hide_banner', '-loglevel', 'error', '-ss', '5', '-i', str(source), '-frames:v', '1', '-f', 'image2pipe', '-vcodec', 'png', '-'], capture_output=True, check=True).stdout
            with Image.open(io.BytesIO(frame)) as image:
                image_outputs(image, images, 'operations-detail')
        print(f'{slug}/{video["name"]}: 1080p video and matching poster ready', flush=True)
    return slug


if __name__ == '__main__':
    with concurrent.futures.ThreadPoolExecutor(max_workers=3) as pool:
        jobs = [pool.submit(prepare, slug, service) for slug, service in MANIFEST['services'].items()]
        for job in concurrent.futures.as_completed(jobs):
            print(f'Completed {job.result()}', flush=True)
