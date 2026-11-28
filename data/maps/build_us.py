"""Build data/maps/us.json for Recall: US states, capitals, cities, rivers, lake labels.

Coordinates are pre-projected (Albers USA layout: conic equal-area for the lower 48,
with Alaska and Hawaii as insets to the south-west), in a ~960 x 500 unit space, y down.
Usage: python3 -I build_us.py <download dir> <output json>
"""
import json, math, sys

DL, OUT = sys.argv[1], sys.argv[2]
R = math.radians

# ---------- projection (port of d3.geoAlbersUsa, scale 1070, translate 480,250) ----------
def conic(phi0, phi1):
    s0 = math.sin(R(phi0)); n = (s0 + math.sin(R(phi1))) / 2
    c = 1 + s0 * (2 * n - s0); r0 = math.sqrt(c) / n
    def raw(l, p):
        r = math.sqrt(max(0.0, c - 2 * n * math.sin(p))) / n
        return r * math.sin(l * n), r0 - r * math.cos(l * n)
    return raw

def make(phi0, phi1, rot, center, k, tx, ty):
    raw = conic(phi0, phi1)
    cx, cy = raw(R(center[0]), R(center[1]))
    def f(lon, lat):
        l = (lon + rot + 180) % 360 - 180
        x, y = raw(R(l), R(lat))
        return tx + (x - cx) * k, ty - (y - cy) * k
    return f

K, TX, TY = 1070, 480, 250
lower48 = make(29.5, 45.5, 96, (-0.6, 38.7), K, TX, TY)
alaska = make(55, 65, 154, (-2, 58.5), 0.35 * K, TX - 0.307 * K, TY + 0.201 * K)
hawaii = make(8, 18, 157, (-3, 19.9), K, TX - 0.205 * K, TY + 0.212 * K)

def region(lon, lat):
    if lat > 50 and (lon < -129 or lon > 170): return 'ak'
    if lat < 23.5 and lon < -150: return 'hi'
    return 'l48'

def proj(lon, lat, reg=None):
    reg = reg or region(lon, lat)
    f = {'ak': alaska, 'hi': hawaii, 'l48': lower48}[reg]
    x, y = f(lon, lat)
    return [round(x, 1), round(y, 1)]

# ---------- geometry helpers ----------
def dp(pts, tol):
    if len(pts) < 3: return pts
    keep = [False] * len(pts); keep[0] = keep[-1] = True
    stack = [(0, len(pts) - 1)]
    while stack:
        a, b = stack.pop()
        (x1, y1), (x2, y2) = pts[a], pts[b]
        dx, dy = x2 - x1, y2 - y1; L = math.hypot(dx, dy) or 1e-9
        best, bi = -1, -1
        for i in range(a + 1, b):
            x0, y0 = pts[i]
            d = abs(dy * x0 - dx * y0 + x2 * y1 - y2 * x1) / L if L > 1e-9 else math.hypot(x0 - x1, y0 - y1)
            if d > best: best, bi = d, i
        if best > tol:
            keep[bi] = True; stack += [(a, bi), (bi, b)]
    return [p for p, k in zip(pts, keep) if k]

def area(r):
    return abs(sum(r[i][0] * r[(i + 1) % len(r)][1] - r[(i + 1) % len(r)][0] * r[i][1] for i in range(len(r)))) / 2

def centroid(r):
    a = cx = cy = 0
    for i in range(len(r)):
        x1, y1 = r[i]; x2, y2 = r[(i + 1) % len(r)]
        f = x1 * y2 - x2 * y1; a += f; cx += (x1 + x2) * f; cy += (y1 + y2) * f
    return [round(cx / (3 * a), 1), round(cy / (3 * a), 1)] if a else r[0]

def pip(x, y, ring):
    inside = False; j = len(ring) - 1
    for i in range(len(ring)):
        xi, yi = ring[i]; xj, yj = ring[j]
        if (yi > y) != (yj > y) and x < (xj - xi) * (y - yi) / ((yj - yi) or 1e-12) + xi:
            inside = not inside
        j = i
    return inside

# ---------- states ----------
LABELS = {  # lon/lat label points where the largest-ring centroid sits badly
    'Florida': (-81.6, 28.3), 'Louisiana': (-92.4, 31.0), 'Michigan': (-84.7, 43.5),
    'California': (-119.6, 37.3), 'Virginia': (-78.7, 37.5), 'Massachusetts': (-71.9, 42.35),
    'New York': (-75.4, 42.9), 'Maryland': (-76.9, 39.45), 'Oklahoma': (-97.4, 35.5),
    'Texas': (-99.3, 31.3), 'Idaho': (-114.6, 44.0), 'Kentucky': (-85.3, 37.6),
    'Hawaii': (-157.4, 20.9), 'Alaska': (-151.5, 63.8), 'New Jersey': (-74.55, 40.1),
    'West Virginia': (-80.6, 38.65), 'Minnesota': (-94.4, 46.0), 'North Carolina': (-79.3, 35.6),
    'Tennessee': (-86.3, 35.85), 'Nevada': (-116.9, 39.2),
}

adm = json.load(open(DL + '/ne_50m_admin_1_states_provinces_lakes.geojson'))
states = []
clip_rings = []  # outer rings in projected space, used to clip rivers
for f in adm['features']:
    p = f['properties']
    if p.get('adm0_a3') != 'USA': continue
    name = p['name']
    reg = 'ak' if name == 'Alaska' else 'hi' if name == 'Hawaii' else 'l48'
    g = f['geometry']
    polys = g['coordinates'] if g['type'] == 'MultiPolygon' else [g['coordinates']]
    rings, outers = [], []
    for poly in polys:
        for ri, ring in enumerate(poly):
            pr = [proj(lon, lat, reg) for lon, lat in ring]
            if ri == 0:
                clip_rings.append(pr)
            s = dp(pr, 0.35)
            if len(s) < 4 or area(s) < (0.6 if ri == 0 else 1.5): continue
            if s[0] == s[-1]: s = s[:-1]
            rings.append(s)
            if ri == 0: outers.append(s)
    lab = proj(*LABELS[name], reg) if name in LABELS else centroid(max(outers, key=area))
    states.append({'name': name, 'abbr': p['postal'], 'label': lab, 'rings': rings})
states.sort(key=lambda s: -sum(area(r) for r in s['rings']))  # big first so small ones paint on top

# ---------- places ----------
CAPITALS = [
    ('Montgomery', 'Alabama', -86.30, 32.38), ('Juneau', 'Alaska', -134.42, 58.30), ('Phoenix', 'Arizona', -112.07, 33.45),
    ('Little Rock', 'Arkansas', -92.29, 34.75), ('Sacramento', 'California', -121.49, 38.58), ('Denver', 'Colorado', -104.99, 39.74),
    ('Hartford', 'Connecticut', -72.68, 41.76), ('Dover', 'Delaware', -75.52, 39.16), ('Tallahassee', 'Florida', -84.28, 30.44),
    ('Atlanta', 'Georgia', -84.39, 33.75), ('Honolulu', 'Hawaii', -157.86, 21.31), ('Boise', 'Idaho', -116.20, 43.62),
    ('Springfield', 'Illinois', -89.65, 39.80), ('Indianapolis', 'Indiana', -86.16, 39.77), ('Des Moines', 'Iowa', -93.61, 41.59),
    ('Topeka', 'Kansas', -95.68, 39.05), ('Frankfort', 'Kentucky', -84.87, 38.20), ('Baton Rouge', 'Louisiana', -91.15, 30.45),
    ('Augusta', 'Maine', -69.78, 44.31), ('Annapolis', 'Maryland', -76.49, 38.98), ('Boston', 'Massachusetts', -71.06, 42.36),
    ('Lansing', 'Michigan', -84.56, 42.73), ('Saint Paul', 'Minnesota', -93.09, 44.95), ('Jackson', 'Mississippi', -90.18, 32.30),
    ('Jefferson City', 'Missouri', -92.17, 38.58), ('Helena', 'Montana', -112.03, 46.59), ('Lincoln', 'Nebraska', -96.70, 40.81),
    ('Carson City', 'Nevada', -119.77, 39.16), ('Concord', 'New Hampshire', -71.54, 43.21), ('Trenton', 'New Jersey', -74.76, 40.22),
    ('Santa Fe', 'New Mexico', -105.94, 35.69), ('Albany', 'New York', -73.76, 42.65), ('Raleigh', 'North Carolina', -78.64, 35.78),
    ('Bismarck', 'North Dakota', -100.78, 46.81), ('Columbus', 'Ohio', -83.00, 39.96), ('Oklahoma City', 'Oklahoma', -97.52, 35.47),
    ('Salem', 'Oregon', -123.04, 44.94), ('Harrisburg', 'Pennsylvania', -76.88, 40.27), ('Providence', 'Rhode Island', -71.41, 41.82),
    ('Columbia', 'South Carolina', -81.03, 34.00), ('Pierre', 'South Dakota', -100.35, 44.37), ('Nashville', 'Tennessee', -86.78, 36.16),
    ('Austin', 'Texas', -97.74, 30.27), ('Salt Lake City', 'Utah', -111.89, 40.76), ('Montpelier', 'Vermont', -72.58, 44.26),
    ('Richmond', 'Virginia', -77.44, 37.54), ('Olympia', 'Washington', -122.90, 47.04), ('Charleston', 'West Virginia', -81.63, 38.35),
    ('Madison', 'Wisconsin', -89.40, 43.07), ('Cheyenne', 'Wyoming', -104.82, 41.14),
]
BIG_CAPITALS = {'Phoenix', 'Atlanta', 'Boston', 'Denver', 'Austin', 'Nashville', 'Indianapolis', 'Columbus', 'Sacramento', 'Salt Lake City', 'Honolulu', 'Oklahoma City'}
CITIES = [  # (name, state, lon, lat, rank) rank 1 = largest
    ('New York', 'New York', -74.01, 40.71, 1), ('Los Angeles', 'California', -118.24, 34.05, 1), ('Chicago', 'Illinois', -87.63, 41.88, 1),
    ('Houston', 'Texas', -95.37, 29.76, 1), ('Philadelphia', 'Pennsylvania', -75.17, 39.95, 1), ('San Antonio', 'Texas', -98.49, 29.42, 2),
    ('San Diego', 'California', -117.16, 32.72, 2), ('Dallas', 'Texas', -96.80, 32.78, 1), ('San Jose', 'California', -121.89, 37.34, 3),
    ('Jacksonville', 'Florida', -81.66, 30.33, 2), ('Fort Worth', 'Texas', -97.33, 32.76, 3), ('San Francisco', 'California', -122.42, 37.77, 1),
    ('Charlotte', 'North Carolina', -80.84, 35.23, 2), ('Seattle', 'Washington', -122.33, 47.61, 1), ('El Paso', 'Texas', -106.49, 31.76, 2),
    ('Detroit', 'Michigan', -83.05, 42.33, 1), ('Memphis', 'Tennessee', -90.05, 35.15, 2), ('Portland', 'Oregon', -122.68, 45.52, 2),
    ('Las Vegas', 'Nevada', -115.14, 36.17, 2), ('Louisville', 'Kentucky', -85.76, 38.25, 2), ('Baltimore', 'Maryland', -76.61, 39.29, 2),
    ('Milwaukee', 'Wisconsin', -87.91, 43.04, 2), ('Albuquerque', 'New Mexico', -106.65, 35.08, 2), ('Tucson', 'Arizona', -110.97, 32.22, 3),
    ('Fresno', 'California', -119.79, 36.74, 3), ('Kansas City', 'Missouri', -94.58, 39.10, 2), ('Miami', 'Florida', -80.19, 25.76, 1),
    ('Omaha', 'Nebraska', -95.94, 41.26, 2), ('Minneapolis', 'Minnesota', -93.27, 44.98, 1), ('Tulsa', 'Oklahoma', -95.99, 36.15, 3),
    ('Wichita', 'Kansas', -97.34, 37.69, 3), ('New Orleans', 'Louisiana', -90.07, 29.95, 1), ('Cleveland', 'Ohio', -81.69, 41.50, 2),
    ('Tampa', 'Florida', -82.46, 27.95, 2), ('Orlando', 'Florida', -81.38, 28.54, 2), ('Pittsburgh', 'Pennsylvania', -80.00, 40.44, 2),
    ('Cincinnati', 'Ohio', -84.51, 39.10, 2), ('St. Louis', 'Missouri', -90.20, 38.63, 1), ('Anchorage', 'Alaska', -149.90, 61.22, 1),
    ('Fairbanks', 'Alaska', -147.72, 64.84, 3), ('Buffalo', 'New York', -78.88, 42.89, 3), ('Birmingham', 'Alabama', -86.80, 33.52, 3),
    ('Charleston', 'South Carolina', -79.93, 32.78, 3), ('Savannah', 'Georgia', -81.09, 32.08, 3), ('Norfolk', 'Virginia', -76.29, 36.85, 3),
    ('Spokane', 'Washington', -117.43, 47.66, 3), ('Reno', 'Nevada', -119.81, 39.53, 3), ('Billings', 'Montana', -108.50, 45.78, 3),
    ('Fargo', 'North Dakota', -96.79, 46.88, 3), ('Sioux Falls', 'South Dakota', -96.73, 43.55, 3), ('Burlington', 'Vermont', -73.21, 44.48, 3),
    ('Portland', 'Maine', -70.26, 43.66, 3), ('Wilmington', 'Delaware', -75.55, 39.74, 3), ('Newark', 'New Jersey', -74.17, 40.74, 3),
    ('Hilo', 'Hawaii', -155.09, 19.72, 3), ('Key West', 'Florida', -81.78, 24.56, 3), ('Corpus Christi', 'Texas', -97.40, 27.80, 3),
    ('Boulder', 'Colorado', -105.27, 40.01, 3), ('Anchorage', None, 0, 0, 0),
]

# Prefer Natural Earth coordinates where the town is present (matched on name and state).
ne = {}
for f in json.load(open(DL + '/ne_10m_populated_places_simple.geojson'))['features']:
    p = f['properties']
    if p.get('adm0name') == 'United States of America':
        ne[(p['name'], p['adm1name'])] = (round(p['longitude'], 3), round(p['latitude'], 3))

def coords(name, state, lon, lat):
    for key in [(name, state), (name.replace('Saint ', 'St. '), state), (name.replace('St. ', 'Saint '), state)]:
        if key in ne:
            nl, nt = ne[key]
            if abs(nl - lon) < 0.6 and abs(nt - lat) < 0.6: return nl, nt
    return lon, lat

places = []
for name, state, lon, lat in CAPITALS:
    lon, lat = coords(name, state, lon, lat)
    x, y = proj(lon, lat)
    places.append({'name': name, 'state': state, 'x': x, 'y': y, 'rank': 1 if name in BIG_CAPITALS else 2, 'layer': 'capitals', 'capital': True})
x, y = proj(-77.04, 38.91)
places.append({'name': 'Washington, D.C.', 'state': 'District of Columbia', 'x': x, 'y': y, 'rank': 1, 'layer': 'capitals', 'capital': True, 'national': True})
seen = set()
for name, state, lon, lat, rank in CITIES:
    if state is None or (name, state) in seen: continue
    seen.add((name, state))
    lon, lat = coords(name, state, lon, lat)
    x, y = proj(lon, lat)
    places.append({'name': name, 'state': state, 'x': x, 'y': y, 'rank': rank, 'layer': 'cities'})

# ---------- rivers ----------
WANT = {
    'Mississippi', 'Missouri', 'Ohio', 'Arkansas', 'Red', 'Rio Grande', 'Colorado', 'Columbia', 'Snake', 'Tennessee',
    'Platte', 'North Platte', 'South Platte', 'Yellowstone', 'Hudson', 'Potomac', 'Sacramento', 'San Joaquin', 'Delaware',
    'Susquehanna', 'Savannah', 'Alabama', 'Tombigbee', 'Brazos', 'Canadian', 'Kansas', 'Illinois', 'Wabash', 'Cumberland',
    'Gila', 'Connecticut', 'Yukon', 'Pecos', 'Willamette', 'Kuskokwim', 'Allegheny', 'Monongahela', 'Trinity', 'Pearl',
    'Chattahoochee', 'Saint Johns', 'Wisconsin', 'Minnesota', 'Green', 'Salmon', 'Mohawk', 'Kentucky', 'Kanawha',
    'Des Moines', 'James', 'Roanoke', 'Santee', 'Klamath', 'Humboldt', 'Sabine', 'Niagara', 'Tanana', 'Koyukuk',
}
RENAME = {'Saint Johns': 'St. Johns'}

def keep_point(lon, lat):
    if lat > 49.05 and -125 < lon < -66: return False          # Canada (lower 48 longitudes)
    if region(lon, lat) == 'ak' and lon > -141.0 and lon < 0: return False  # Yukon in Canada
    if lat < 32.5 and lon < -114.6 and lon > -118: return False  # lower Colorado in Mexico
    return True

rivers = {}
src = json.load(open(DL + '/ne_10m_rivers_lake_centerlines.geojson'))
for f in src['features']:
    p = f['properties']; g = f['geometry']
    name = p.get('name')
    if not g or name not in WANT: continue
    lines = g['coordinates'] if g['type'] == 'MultiLineString' else [g['coordinates']]
    for line in lines:
        if not any(-170 < x < -66 and 24 < y < 72 for x, y in line): continue
        lab = name
        mx = sum(x for x, _ in line) / len(line); my = sum(y for _, y in line) / len(line)
        if name == 'Red' and my > 45: lab = 'Red (of the North)'
        if name == 'Colorado' and mx > -103: lab = 'Colorado (Texas)'
        if name == 'Green' and mx > -100: continue          # Green River, Kentucky: too minor here
        if name == 'Columbia' and my > 49.5: continue
        if name == 'James' and mx < -90: continue            # James River, Dakotas
        if name == 'Salmon' and mx > -110: continue
        lab = RENAME.get(lab, lab)
        seg = []
        for lon, lat in line:
            if keep_point(lon, lat):
                seg.append(proj(lon, lat))
            else:
                if len(seg) > 1: rivers.setdefault(lab, []).append(seg)
                seg = []
        if len(seg) > 1: rivers.setdefault(lab, []).append(seg)

river_out = []
for name, segs in sorted(rivers.items()):
    s = [dp(seg, 0.3) for seg in segs]
    s = [x for x in s if len(x) > 1]
    if s: river_out.append({'name': name, 'coords': s})

# ---------- lake labels (shown with the rivers layer) ----------
LAKES = [('Lake Superior', -87.5, 47.6, 1), ('Lake Michigan', -87.0, 43.8, 1), ('Lake Huron', -82.3, 44.6, 1),
         ('Lake Erie', -81.2, 42.25, 1), ('Lake Ontario', -77.8, 43.6, 1), ('Great Salt Lake', -112.5, 41.15, 2),
         ('Lake Okeechobee', -80.85, 26.95, 3), ('Lake Champlain', -73.3, 44.55, 3), ('Lake Tahoe', -120.04, 39.09, 3),
         ('Lake of the Woods', -94.9, 49.35, 3), ('Lake Mead', -114.4, 36.15, 3)]
lakes = []
for name, lon, lat, rank in LAKES:
    x, y = proj(lon, lat)
    lakes.append({'name': name, 'x': x, 'y': y, 'rank': rank})

out = {'projected': True, 'states': states, 'places': places, 'rivers': river_out, 'lakeLabels': lakes}
json.dump(out, open(OUT, 'w'), ensure_ascii=False, separators=(',', ':'))
print('states', len(states), 'places', len(places), 'rivers', len(river_out), 'lakes', len(lakes))
print('rivers:', ', '.join(r['name'] for r in river_out))
missing = [c for c in CAPITALS if not any(p['name'] == c[0] and p['state'] == c[1] for p in places)]
print('missing capitals:', missing)
