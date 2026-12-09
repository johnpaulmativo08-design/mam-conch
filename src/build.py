import base64, hashlib, json, pathlib, sys
# Builds ../index.html from the files in this folder. Run: python build.py .
D = pathlib.Path(sys.argv[1]).resolve()
seal = 'data:image/jpeg;base64,' + base64.b64encode((D / "seal.jpg").read_bytes()).decode()
css = (D / 'app.css').read_text(encoding='utf-8')
js = '\n'.join((D / f).read_text(encoding='utf-8') for f in ['core.js', 'views1.js', 'views2.js', 'db.js', 'sis.js', 'app.js']).replace('__SEAL__', seal)
# Build id = short hash of the page content; written to version.json so open pages can tell a newer version exists.
build = hashlib.sha256((css + js + (D.parent / 'config.js').read_text(encoding='utf-8')).encode()).hexdigest()[:10]
html = ('<!doctype html>\n<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">\n'
        '<title>Sinag Library LMS</title>\n'
        # Fonts, covers and photos are local files (assets/), so nothing is fetched from the internet in demo mode.
        '<style>\n' + css + '\n</style>\n'
        # config.js holds the Supabase Project URL + publishable key (empty = demo with sample records)
        '<script>window.LMS_BUILD=\'' + build + '\'</script>\n'
        '<script src="config.js?v=' + build + '"></script>\n'
        # The Supabase library (supabase-js 2.45.4, saved in assets/vendor) is loaded only when config.js has a library or SIS address.
        '<script>if(window.LMS_CONFIG&&(LMS_CONFIG.supabaseUrl||LMS_CONFIG.sisUrl))document.write(\'<script src="assets/vendor/supabase.js?v=' + build + '"><\\/script>\')</script>\n'
        '</head><body>\n<div id="app"></div>\n<script>\n' + js + '\n</script>\n</body></html>\n')
(D.parent / 'index.html').write_text(html, encoding='utf-8')
(D.parent / 'version.json').write_text(json.dumps({'build': build}) + '\n', encoding='utf-8')
print('ok', len(html), build)
