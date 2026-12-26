# Service banner media

The v2 media is illustrative stock imagery, not documentation of RJ Holley projects.
Each service has three 2560 × 1440 WebP banners, two 1920 × 1080 H.264 MP4 clips,
matching 1920 × 1080 video posters, and 640 × 360 thumbnails. Clips are muted,
up to 12 seconds long and use fast-start MP4 for web playback.

Local output directories:

- `prisma/assets/service-media/images/<service-slug>/`
- `prisma/assets/service-media/videos/<service-slug>/`

These source assets belong to the backend repository. The seeder copies them to
`uploads/seed/service-media/`, served by the backend at `/uploads/seed/service-media/`.
Runtime uploads remain ignored by Git; the reusable sources in `prisma/assets` are versioned.

## Sources

All stock assets are from [Pexels](https://www.pexels.com/license/).
Exact source IDs and download URLs are maintained in `service-media-sources.json`.

| Service | Photos | Footage |
| --- | --- | --- |
| Port & Vessel Discharge | [Vessel at quay](https://www.pexels.com/photo/ship-in-port-12069507/), [Cargo terminal](https://www.pexels.com/photo/cargo-cranes-with-containers-at-shipping-port-36652844/) | [Port aerial](https://www.pexels.com/video/drone-footage-of-cargo-containers-in-a-port-6618031/), [Vessel operations](https://www.pexels.com/video/container-ship-in-commercial-dock-10452020/) |
| Abnormal & Sensitive Cargo | [Equipment on trailer](https://www.pexels.com/photo/yellow-construction-vehicle-on-flatbed-trailer-38095094/), [Heavy machinery haul](https://www.pexels.com/photo/cargo-truck-transporting-a-heavy-machinery-5961982/) | [Heavy equipment loading](https://www.pexels.com/video/a-back-hoe-excavator-putting-soil-in-a-truck-6565442/), split into two non-overlapping sequences |
| Technical Transport Services | [Engineering plans](https://www.pexels.com/photo/serious-engineer-working-on-laptop-with-blueprints-3932298/), [Planning workbench](https://www.pexels.com/photo/a-laptop-on-a-work-table-5846172/) | [Engineering review](https://www.pexels.com/video/an-engineer-holding-blueprints-while-talking-with-her-colleague-8829009/), [Site planning](https://www.pexels.com/video/engineers-having-a-discussion-8964378/) |

The third banner image for each service is a full-resolution frame from its first
video. Posters and thumbnail images come from the corresponding media source.

## Rebuild and verify

Install the processing dependencies in your Python environment:

```powershell
python -m pip install pillow imageio-ffmpeg
python scripts/prepare-service-media.py
python scripts/check-service-media.py
```

Sources are cached in the OS temporary directory. Existing prepared video files
are retained on reruns; remove the specific generated v2 video and its poster
before deliberately regenerating that clip. Run the seeder again after regeneration
to refresh the served copies.

From `rj_holley_backend`, copy seed assets to uploads and preserve existing media:

```powershell
npm run seed:service-media
```

To explicitly replace the older bundled examples on existing services:

```powershell
npm run seed:service-media -- --replace-bundled
```

This replaces bundled examples, preserves custom uploads and existing captions,
and writes a backup of the original service details to the OS temporary directory.
The standard `seed:service-details` also installs these backend assets and uses
this catalog when creating details for a service with no saved details. No frontend
repository or external media host is required at runtime. Slider behavior is unchanged.
