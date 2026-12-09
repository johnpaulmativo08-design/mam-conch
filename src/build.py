import base64, hashlib, json, pathlib, sys

D = pathlib.Path(sys.argv[1]).resolve()
seal = 'data:image/jpeg;base64,' + base64.b64encode((D / "seal.jpg").read_bytes()).decode()
css = (D / 'app.css').read_text(encoding='utf-8')
js = '\n'.join((D / f).read_text(encoding='utf-8') for f in ['core.js', 'views1.js', 'views2.js', 'db.js', 'sis.js', 'app.js']).replace('__SEAL__', seal)

build = hashlib.sha256((css + js + (D.parent / 'config.js').read_text(encoding='utf-8')).encode()).hexdigest()[:10]
html = ('<!doctype html>\n<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">\n'
        '<title>Sinag Library LMS</title>\n'

        '<style>\n' + css + '\n</style>\n'

        '<script>window.LMS_BUILD=\'' + build + '\'</script>\n'
        '<script src="config.js?v=' + build + '"></script>\n'

        '<script>if(window.LMS_CONFIG&&(LMS_CONFIG.supabaseUrl||LMS_CONFIG.sisUrl))document.write(\'<script src="assets/vendor/supabase.js?v=' + build + '"><\\/script>\')</script>\n'
        '</head><body>\n<div id="app"></div>\n<script>\n' + js + '\n</script>\n</body></html>\n')
(D.parent / 'index.html').write_text(html, encoding='utf-8')
(D.parent / 'version.json').write_text(json.dumps({'build': build}) + '\n', encoding='utf-8')
print('ok', len(html), build)
