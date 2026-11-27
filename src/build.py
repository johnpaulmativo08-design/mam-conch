import base64, pathlib, sys
# Builds ../index.html from the files in this folder. Run: python build.py .
D = pathlib.Path(sys.argv[1]).resolve()
seal = 'data:image/jpeg;base64,' + base64.b64encode((D / "seal.jpg").read_bytes()).decode()
css = (D / 'app.css').read_text(encoding='utf-8')
js = '\n'.join((D / f).read_text(encoding='utf-8') for f in ['core.js', 'views1.js', 'views2.js', 'db.js', 'app.js']).replace('__SEAL__', seal)
html = ('<!doctype html>\n<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">\n'
        '<title>Sinag Library LMS</title>\n'
        '<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>\n'
        '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Source+Serif+4:opsz,wght@8..60,500;8..60,600&display=swap">\n'
        '<style>\n' + css + '\n</style>\n'
        # config.js holds the Supabase Project URL + publishable key (empty = demo with sample records)
        '<script src="config.js"></script>\n'
        '<script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.js"></script>\n'
        '</head><body>\n<div id="app"></div>\n<script>\n' + js + '\n</script>\n</body></html>\n')
(D.parent / 'index.html').write_text(html, encoding='utf-8')
print('ok', len(html))
