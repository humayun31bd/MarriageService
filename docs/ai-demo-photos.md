# AI demo photos: prompts and import

Use a generator whose license allows commercial use (Midjourney paid plan, Leonardo, ChatGPT/DALL-E, Generated.Photos).
Never use photos of real people. Profiles using these images are shown as "Sample · AI photo".

## Output needed
- `male/1.jpg ... male/300.jpg`, `female/1.jpg ... female/300.jpg`
- Square, at least 800x800, one person, head and shoulders, face clearly visible, no text, no watermark.

## Base prompt (keep identical for a consistent look)
> Photorealistic head-and-shoulders portrait of a {PERSON}, Bangladeshi, {AGE} years old, {OUTFIT}, natural soft daylight, gentle smile, looking at camera, plain {BG} background, sharp focus, 85mm lens, modest and respectful, no text, no watermark

Midjourney: append ` --ar 1:1 --style raw --v 6`. ChatGPT: ask for "a square image".

## Variables (rotate so faces differ)
- PERSON (male): young Bangladeshi man / Bangladeshi man with short beard / clean-shaven Bangladeshi man with glasses
- PERSON (female): young Bangladeshi woman / Bangladeshi woman with long black hair / Bangladeshi woman wearing a hijab
- AGE: male 25-37, female 20-31
- OUTFIT (male): white panjabi / light blue formal shirt / dark blazer over shirt / casual polo shirt / cream panjabi with embroidered collar
- OUTFIT (female): colourful cotton sari / salwar kameez with orna / pastel hijab and modest kameez / maroon sari with small gold earrings / simple kurti
- BG: light grey / soft beige / pale blue / off-white studio / blurred green garden

Skin tones: mention "light brown", "wheatish" or "medium brown" complexion across images for realistic variety.

## Examples
- Photorealistic head-and-shoulders portrait of a Bangladeshi man with short beard, 29 years old, white panjabi, natural soft daylight, gentle smile, looking at camera, plain light grey background, sharp focus, 85mm lens, modest and respectful, no text, no watermark
- Photorealistic head-and-shoulders portrait of a Bangladeshi woman wearing a hijab, 24 years old, pastel hijab and modest kameez, wheatish complexion, natural soft daylight, gentle smile, looking at camera, plain soft beige background, sharp focus, 85mm lens, modest and respectful, no text, no watermark

## Import (from the project folder)
```
node deploy/deploy.mjs demophotos D:\ai-photos
```
Each demo profile (featured first) gets the next photo of its gender. Previous demo photos are replaced.
