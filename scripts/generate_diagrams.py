"""Writes docs/diagrams/architecture.drawio (9 pages). Run: python scripts/generate_diagrams.py
Export: draw.io -x -f png -p <page, from 1> -o docs/diagrams/<n>.png docs/diagrams/architecture.drawio
"""

import pathlib
from xml.sax.saxutils import escape

OUT = pathlib.Path(__file__).resolve().parent.parent / "docs" / "diagrams" / "architecture.drawio"

# One color meaning on every page
OURS = "#1971C2"  # built in this repo
EXT = "#E8590C"  # outside systems and people's tools
DATA = "#2B8A3E"  # data stores, queues, caches
INFRA = "#495057"  # hosting, CI, network
RED = "#C92A2A"  # failure path
GREY = "#868E96"
FILL = {OURS: "#E7F5FF", EXT: "#FFF4E6", DATA: "#EBFBEE", INFRA: "#F1F3F5", RED: "#FFF5F5"}

# AWS architecture icon colors (official categories)
AWS_COMPUTE = "#ED7100"
AWS_DB = "#C925D1"
AWS_STORAGE = "#7AA116"
AWS_NET = "#8C4FFF"
AWS_SEC = "#DD344C"
AWS_MGMT = "#E7157B"
AWS_APP = "#E7157B"


class Page:
    def __init__(self, key, name, w=1500, h=900):
        self.key, self.name, self.w, self.h = key, name, w, h
        self.cells, self.n = [], 1

    def id(self):
        self.n += 1
        return f"{self.key}{self.n}"

    def add(self, style, value="", x=0, y=0, w=120, h=60, parent="1", edge=False, src=None, tgt=None, points=None):
        cid = self.id()
        a = f'id="{cid}" value="{escape(value, {chr(34): "&quot;"})}" style="{style}" parent="{parent}"'
        if edge:
            a += ' edge="1"' + (f' source="{src}"' if src else "") + (f' target="{tgt}"' if tgt else "")
            pts = ""
            if points:
                pts = '<Array as="points">' + "".join(f'<mxPoint x="{px}" y="{py}"/>' for px, py in points) + "</Array>"
            geo = f'<mxGeometry relative="1" as="geometry">{pts}</mxGeometry>'
        else:
            a += ' vertex="1"'
            geo = f'<mxGeometry x="{x}" y="{y}" width="{w}" height="{h}" as="geometry"/>'
        self.cells.append(f"<mxCell {a}>{geo}</mxCell>")
        return cid

    def title(self, text, sub=""):
        self.add("text;html=1;fontSize=20;fontStyle=1;align=left;verticalAlign=middle;", text, 40, 16, 1000, 32)
        if sub:
            self.add("text;html=1;fontSize=12;fontColor=#495057;align=left;verticalAlign=middle;", sub, 40, 46, 1300, 22)

    def box(self, label, x, y, w, h, color, bold=False, size=12):
        return self.add(
            f"rounded=1;arcSize=8;html=1;whiteSpace=wrap;fillColor={FILL.get(color, '#FFFFFF')};strokeColor={color};"
            f"strokeWidth=1.5;fontSize={size};{'fontStyle=1;' if bold else ''}",
            label, x, y, w, h,
        )

    def db(self, label, x, y, w=120, h=74, color=DATA):
        return self.add(
            f"shape=cylinder3;boundedLbl=1;backgroundOutline=1;size=10;html=1;whiteSpace=wrap;fillColor={FILL[color]};"
            f"strokeColor={color};strokeWidth=1.5;fontSize=11;",
            label, x, y, w, h,
        )

    def queue(self, label, x, y, w=150, h=48):
        return self.add(
            f"shape=mxgraph.basic.layered_rect;dx=8;html=1;whiteSpace=wrap;fillColor={FILL[DATA]};strokeColor={DATA};"
            "strokeWidth=1.5;fontSize=11;",
            label, x, y, w, h,
        )

    def redis(self, label, x, y, size=54):
        # Official Redis logo shape from the draw.io "mscae" / "cisco" set is not stable; use the AWS ElastiCache icon.
        return self.aws("elasticache_for_redis", label, x, y, AWS_DB, size)

    def group(self, label, x, y, w, h, color, dashed=True):
        return self.add(
            f"rounded=1;arcSize=3;html=1;fillColor=none;{'dashed=1;' if dashed else ''}strokeColor={color};strokeWidth=2;"
            f"verticalAlign=top;align=left;spacingLeft=10;spacingTop=4;fontStyle=1;fontColor={color};fontSize=12;",
            label, x, y, w, h,
        )

    def aws_group(self, kind, label, x, y, w, h, stroke, dashed=False):
        icons = {"cloud": "group_aws_cloud_alt", "region": "group_region", "vpc": "group_vpc2",
                 "public": "group_security_group", "private": "group_security_group", "az": None}
        icon = icons.get(kind)
        style = (
            f"points=[];outlineConnect=0;html=1;whiteSpace=wrap;fontSize=12;fontStyle=1;container=1;collapsible=0;"
            f"recursiveResize=0;shape=mxgraph.aws4.group;grIcon=mxgraph.aws4.{icon};strokeColor={stroke};fillColor=none;"
            f"verticalAlign=top;align=left;spacingLeft=30;fontColor={stroke};{'dashed=1;' if dashed else 'dashed=0;'}"
            if icon else
            f"rounded=0;html=1;fillColor=none;dashed=1;strokeColor={stroke};verticalAlign=top;align=center;fontColor={stroke};fontSize=12;fontStyle=1;"
        )
        return self.add(style, label, x, y, w, h)

    def aws(self, res, label, x, y, color, size=54):
        return self.add(
            f"sketch=0;outlineConnect=0;fontColor=#232F3E;gradientColor=none;fillColor={color};strokeColor=#ffffff;dashed=0;"
            f"verticalLabelPosition=bottom;verticalAlign=top;align=center;html=1;fontSize=11;fontStyle=0;aspect=fixed;"
            f"shape=mxgraph.aws4.resourceIcon;resIcon=mxgraph.aws4.{res};labelBackgroundColor=#FFFFFF;",
            label, x, y, size, size,
        )

    def person(self, label, x, y):
        return self.add(
            "shape=umlActor;verticalLabelPosition=bottom;verticalAlign=top;html=1;outlineConnect=0;fontSize=12;"
            "strokeColor=#343A40;fillColor=#FFFFFF;",
            label, x, y, 30, 56,
        )

    def arrow(self, s, t, label="", color=GREY, dashed=False, points=None, both=False):
        return self.add(
            f"edgeStyle=orthogonalEdgeStyle;rounded=1;html=1;endArrow=block;endFill=1;strokeColor={color};strokeWidth=1.5;"
            f"fontSize=10;labelBackgroundColor=#FFFFFF;{'dashed=1;' if dashed else ''}{'startArrow=block;startFill=1;' if both else ''}",
            label, edge=True, src=s, tgt=t, points=points,
        )

    def line(self, s, t, label=""):
        return self.add(f"endArrow=none;html=1;strokeColor={GREY};fontSize=10;labelBackgroundColor=#FFFFFF;", label, edge=True, src=s, tgt=t)

    def text(self, label, x, y, w=300, h=24, size=11, bold=False, color="#212529", align="left"):
        return self.add(
            f"text;html=1;whiteSpace=wrap;align={align};verticalAlign=middle;fontSize={size};fontColor={color};"
            f"{'fontStyle=1;' if bold else ''}",
            label, x, y, w, h,
        )

    def legend(self, x, y):
        self.text("Legend", x, y, 120, 20, 12, True)
        for i, (c, t) in enumerate([(OURS, "Built in this repo"), (EXT, "Outside system / user tool"),
                                    (DATA, "Data store / queue / cache"), (INFRA, "Hosting / CI / network"),
                                    (RED, "Failure path")]):
            self.add(f"rounded=1;html=1;fillColor={FILL[c]};strokeColor={c};strokeWidth=1.5;", "", x, y + 26 + i * 22, 16, 14)
            self.text(t, x + 24, y + 21 + i * 22, 190, 22, 11)

    def table(self, title, fields, x, y, color=DATA, w=240):
        h = 26 + 16 * len(fields)
        cid = self.add(
            f"swimlane;fontStyle=1;startSize=26;fillColor={FILL.get(color, '#fff')};strokeColor={color};html=1;fontSize=12;",
            title, x, y, w, h,
        )
        self.add("text;html=1;align=left;verticalAlign=top;spacingLeft=6;fontSize=10;whiteSpace=wrap;",
                 "<br>".join(fields), 0, 26, w, h - 26, parent=cid)
        return cid

    def az(self, path, label, x, y, size=50):
        return self.add(
            f"image;aspect=fixed;html=1;points=[];align=center;fontSize=11;image=img/lib/azure2/{path}.svg;"
            "verticalLabelPosition=bottom;verticalAlign=top;labelBackgroundColor=#FFFFFF;",
            label, x, y, size, size,
        )

    def phone(self, label, x, y, color=OURS):
        return self.add(
            f"shape=mxgraph.android.phone2;strokeWidth=2;html=1;fillColor={FILL[color]};strokeColor={color};"
            "verticalLabelPosition=bottom;verticalAlign=top;fontSize=11;whiteSpace=wrap;",
            label, x, y, 50, 90,
        )

    def state(self, label, x, y, color=OURS, w=150, h=50):
        return self.add(
            f"rounded=1;arcSize=30;html=1;whiteSpace=wrap;fillColor={FILL[color]};strokeColor={color};fontSize=11;",
            label, x, y, w, h,
        )

    def dot(self, x, y):
        return self.add("ellipse;html=1;fillColor=#212529;strokeColor=none;", "", x, y, 20, 20)

    def xml(self):
        edges = [c for c in self.cells if 'edge="1"' in c]
        others = [c for c in self.cells if 'edge="1"' not in c]
        body = '<mxCell id="0"/><mxCell id="1" parent="0"/>' + "".join(edges + others)
        return (
            f'<diagram id="{self.key}" name="{escape(self.name)}"><mxGraphModel dx="{self.w}" dy="{self.h}" grid="1" gridSize="10" '
            f'guides="1" tooltips="1" connect="1" arrows="1" fold="1" page="1" pageScale="1" pageWidth="{self.w}" '
            f'pageHeight="{self.h}" math="0" shadow="0"><root>{body}</root></mxGraphModel></diagram>'
        )


pages = []

# ---------- 1. Context ----------
p = Page("ctx", "1 System context", 1400, 720)
p.title("System context (C4 level 1)", "Test framework for Saleor: storefront, dashboard and API, run locally and in CI")
qa = p.person("QA engineer", 80, 280)
dev = p.person("Developer", 80, 470)
fw = p.box("<b>saleor-e2e-framework</b><br>Playwright + Cypress<br>page objects, fixtures, API helpers", 300, 260, 260, 100, OURS)
gh = p.box("<b>GitHub Actions</b><br>PR, push, nightly", 300, 470, 260, 64, INFRA)
sut = p.group("Saleor under test (open source, self-hosted)", 700, 120, 420, 420, EXT)
sf = p.box("<b>Storefront</b><br>Next.js 16, pinned commit", 740, 170, 340, 60, EXT)
dash = p.box("<b>Dashboard</b><br>staff admin, 3.23.47", 740, 260, 340, 60, EXT)
api = p.box("<b>Saleor API</b><br>GraphQL, 3.23.54", 740, 350, 340, 60, EXT)
mail = p.box("<b>Mailpit</b><br>catches order emails", 740, 440, 340, 60, EXT)
rep = p.box("<b>Reports</b><br>Playwright HTML, Allure,<br>flaky report", 300, 600, 260, 70, OURS)
p.arrow(qa, fw, "runs, writes tests")
p.arrow(dev, gh, "opens PR")
p.arrow(gh, fw, "runs shards")
p.arrow(fw, sf, "browser")
p.arrow(fw, dash, "browser")
p.arrow(fw, api, "test data (app token)")
p.arrow(fw, rep, "results")
p.legend(1180, 470)
pages.append(p)

# ---------- 2. Containers ----------
p = Page("cnt", "2 Containers", 1500, 860)
p.title("Containers (C4 level 2)", "What runs where in a test run")
p.group("Test runners (this repo)", 40, 90, 640, 600, OURS)
pw = p.box("<b>Playwright 1.66</b><br>projects: setup, storefront, storefront-firefox,<br>dashboard, journeys, visual, a11y, unit", 70, 130, 580, 80, OURS)
po = p.box("<b>Page objects</b><br>src/pages: storefront 4, dashboard 5", 70, 240, 280, 64, OURS)
fx = p.box("<b>Fixtures</b><br>api, product factory + cleanup,<br>console-error guard", 370, 240, 280, 64, OURS)
ah = p.box("<b>API helpers</b><br>SaleorApi, catalog, checkout<br>(dummy gateway)", 70, 330, 280, 64, OURS)
ax = p.box("<b>axe-core 4.14</b><br>WCAG 2.1 AA, reviewed baseline", 370, 330, 280, 64, OURS)
cy = p.box("<b>Cypress 16.5</b><br>e2e: dashboard (cy.session, intercepts)<br>component: storefront UI via Vite", 70, 430, 580, 80, OURS)
fl = p.box("<b>flaky-report.ts</b><br>reads Playwright JSON", 70, 540, 280, 60, OURS)
al = p.box("<b>Allure 2.46</b><br>Playwright + Cypress results", 370, 540, 280, 60, OURS)
p.group("Saleor (Docker Compose)", 760, 90, 700, 600, EXT)
sf = p.box("<b>storefront</b> :3000<br>Next.js, built from pinned commit", 790, 130, 300, 60, EXT)
dash = p.box("<b>dashboard</b> :9000<br>nginx, React SPA", 1130, 130, 300, 60, EXT)
api = p.box("<b>api</b> :8000<br>Django, GraphQL", 790, 250, 300, 60, EXT)
mig = p.box("<b>migrate</b><br>one-shot, runs first", 1130, 250, 300, 60, EXT)
wk = p.box("<b>worker</b><br>Celery: emails, webhooks", 790, 370, 300, 60, EXT)
bt = p.box("<b>beat</b><br>Celery: search index, order expiry", 1130, 370, 300, 60, EXT)
pg = p.db("PostgreSQL 15", 820, 500)
vk = p.redis("Valkey 8.1<br>cache + broker", 1000, 510)
mp = p.box("<b>mailpit</b> :8025", 1180, 510, 200, 50, EXT)
p.arrow(pw, sf, "HTTP")
p.arrow(pw, dash, "", points=[(360, 104), (1280, 104)])
p.arrow(ah, api, "GraphQL")
p.arrow(cy, dash, "", points=[(700, 470), (700, 104), (1280, 104)])
p.arrow(sf, api, "GraphQL")
p.arrow(dash, api, "GraphQL", points=[(1280, 230), (940, 230)])
p.arrow(api, pg, "", points=[(775, 280), (775, 537)])
p.arrow(api, vk, "", points=[(1110, 280), (1110, 490), (1027, 490)])
p.arrow(wk, vk, "tasks", points=[(1000, 460)])
p.arrow(bt, vk, "schedules", points=[(1280, 460), (1030, 460)])
p.arrow(wk, mp, "SMTP")
p.legend(1250, 720)
pages.append(p)

# ---------- 3. Deployment ----------
p = Page("dep", "3 CI deployment", 1500, 860)
p.title("CI deployment (GitHub Actions)", "Every job starts its own Saleor in Docker; nothing shared between runs")
p.group("GitHub Actions, ubuntu-latest runners", 40, 90, 1420, 640, INFRA)
ck = p.box("<b>check</b><br>Biome, tsc, unit tests", 70, 140, 220, 64, INFRA)
p.group("playwright (matrix 3 shards)", 340, 130, 520, 260, INFRA)
shards = [p.box(f"<b>shard {i+1}/3</b><br>Saleor compose + storefront<br>Chromium, Firefox (@smoke)", 360 + i * 165, 180, 155, 90, OURS) for i in range(3)]
p.text("blob report + allure-results per shard", 360, 290, 480, 22, 11)
cyj = p.box("<b>cypress</b><br>component (Vite), then e2e (Chrome)", 340, 420, 300, 64, OURS)
qj = p.box("<b>quarantine</b> (non-blocking)<br>@quarantine x3, no retries", 340, 520, 300, 64, EXT)
bj = p.box("<b>burn-in</b> (nightly 03:00)<br>stable tests x5, no retries", 340, 620, 300, 64, EXT)
rj = p.box("<b>report</b><br>merge-reports: HTML + JSON<br>flaky report (fails over 5%)<br>Allure generate", 960, 200, 260, 110, OURS)
art = p.db("Artifacts<br>reports 14 d,<br>burn-in 30 d", 1020, 420, 140, 90)
cache = p.db("actions/cache<br>storefront .next,<br>pnpm store", 700, 600, 140, 90)
summ = p.box("<b>Job summary</b><br>flaky table in the PR run", 960, 560, 260, 60, INFRA)
p.arrow(ck, cyj, "", points=[(180, 452)])
p.arrow(ck, qj, "", points=[(180, 552)])
p.arrow(ck, bj, "", points=[(180, 652)])
p.arrow(ck, shards[0], "")
p.arrow(shards[2], rj, "blobs")
p.arrow(cyj, rj, "allure", points=[(920, 452), (920, 290)])
p.arrow(rj, art)
p.arrow(rj, summ, "", points=[(1240, 255), (1240, 590)])
p.arrow(cache, shards[2], "restore", dashed=True, points=[(770, 330)])
p.legend(1250, 640)
pages.append(p)

# ---------- 4. Data flow ----------
p = Page("df", "4 Data flow", 1500, 820)
p.title("Data flow", "Top: test data through Saleor. Bottom: results into reports")
fac = p.box("<b>product factory</b><br>unique name, price, stock", 40, 120, 200, 64, OURS)
apiN = p.box("<b>Saleor API</b><br>productCreate, channel listing,<br>variant, stock", 300, 120, 220, 64, EXT)
db_ = p.db("PostgreSQL", 580, 115)
idx = p.box("<b>beat</b> search index<br>every 20 s to 2 min", 580, 230, 180, 54, EXT)
sfN = p.box("<b>Storefront</b><br>PDP, bag, checkout", 780, 120, 200, 64, EXT)
pay = p.box("<b>API helper</b><br>billing, delivery,<br>dummy payment, complete", 1040, 120, 200, 64, OURS)
dashN = p.box("<b>Dashboard</b><br>order: fulfil", 1290, 120, 170, 64, EXT)
p.arrow(fac, apiN, "app token")
p.arrow(apiN, db_)
p.arrow(db_, sfN, "SSR + GraphQL")
p.arrow(db_, idx, "dirty rows", dashed=True)
p.arrow(sfN, pay, "checkout id<br>from URL")
p.arrow(pay, dashN, "order id")
p.text("Cleanup: fixture deletes every product it created, even when the test fails", 40, 300, 600, 22, 11)
res = p.box("<b>Playwright shards</b><br>blob-report/*.zip", 40, 460, 210, 64, OURS)
mer = p.box("<b>merge-reports</b><br>HTML + results.json", 320, 460, 210, 64, OURS)
flk = p.box("<b>flaky-report.ts</b><br>flaky = passed on retry<br>or mixed across repeats", 600, 460, 230, 70, OURS)
outj = p.db("flaky-report.json<br>+ job summary", 900, 455, 160, 80)
alr = p.box("<b>allure-results</b><br>Playwright + Cypress", 320, 600, 210, 64, OURS)
alg = p.box("<b>allure generate</b><br>one report, history", 600, 600, 230, 64, OURS)
gate = p.box("<b>gate</b><br>exit 1 if a non-quarantined<br>test flakes over 5%", 1120, 460, 230, 70, RED)
p.arrow(res, mer)
p.arrow(mer, flk, "JSON")
p.arrow(flk, outj)
p.arrow(outj, gate)
p.arrow(res, alr, "", dashed=True)
p.arrow(alr, alg)
p.legend(1200, 600)
pages.append(p)

# ---------- 5. Sequence ----------
p = Page("seq", "5 Sequence", 1500, 900)
p.title("Sequence: shopper-to-fulfilment journey", "Happy path in black, failure path in red (retry decides flaky vs failed)")
cols = [("Test runner", OURS), ("Fixtures / API helper", OURS), ("Saleor API", EXT), ("Storefront", EXT), ("Dashboard", EXT)]
xs = []
for i, (n, c) in enumerate(cols):
    x = 80 + i * 270
    xs.append(x + 90)
    p.box(f"<b>{n}</b>", x, 90, 180, 40, c)
    p.add(f"line;strokeWidth=1;direction=south;html=1;dashed=1;strokeColor={GREY};", "", x + 89, 130, 2, 720)
msgs = [
    (0, 1, "product fixture", 160), (1, 2, "productCreate + listing + variant + stock", 190),
    (0, 3, "open PDP (waitUntil: commit), Add to bag", 230), (3, 2, "checkoutCreate / linesAdd", 260),
    (0, 3, "bag, Checkout, email + shipping address", 300), (3, 2, "checkout email + address update", 330),
    (0, 1, "completeWithDummyPayment(checkout id)", 370), (1, 2, "billing, delivery method, paymentCreate, checkoutComplete", 400),
    (2, 1, "order id, number", 430), (0, 4, "staff context (.auth/admin.json): order page, Fulfill", 470),
    (4, 2, "orderFulfill", 500), (0, 2, "query order.status == FULFILLED", 540),
]
for a, b, label, y in msgs:
    p.add(f"endArrow=block;endFill=1;html=1;strokeColor=#212529;fontSize=10;labelBackgroundColor=#FFFFFF;", label,
          edge=True, points=None)
    p.cells[-1] = p.cells[-1].replace('<mxGeometry relative="1" as="geometry"></mxGeometry>',
        f'<mxGeometry relative="1" as="geometry"><mxPoint x="{xs[a]}" y="{y}" as="sourcePoint"/><mxPoint x="{xs[b]}" y="{y}" as="targetPoint"/></mxGeometry>')
p.add(f"rounded=1;arcSize=4;html=1;whiteSpace=wrap;fillColor={FILL[RED]};strokeColor={RED};strokeWidth=1.5;fontSize=12;align=left;verticalAlign=top;spacingLeft=12;spacingTop=6;",
      "<b>alt: step fails</b> (timeout, assertion, console error)", 70, 590, 1300, 210)
fails = [(0, 0, "trace, video, screenshot kept; fixture cleanup still deletes the product", 650),
         (0, 0, "CI: retry up to 2. Pass on retry = flaky (reported, not hidden). Fail 3 times = failed, build red", 690),
         (0, 0, "flaky-report.ts: flake rate over 5% and not @quarantine = gate fails; quarantine job keeps measuring", 740)]
for _, _, label, y in fails:
    p.text(label, 100, y - 12, 1200, 24, 11, color=RED)
pages.append(p)

# ---------- 6. Use cases ----------
p = Page("uc", "6 Use cases", 1400, 760)
p.title("Use cases", "Who uses the framework and for what")
qa = p.person("QA engineer", 80, 200)
dv = p.person("Developer", 80, 470)
ci = p.person("CI (scheduler)", 1240, 330)
p.group("saleor-e2e-framework", 260, 90, 880, 620, OURS)
ucs = [("Run smoke (@smoke) locally", 300, 130), ("Write a test with page objects + fixtures", 300, 210),
       ("Update visual baselines (Linux image)", 300, 290), ("Review a11y baseline", 300, 370),
       ("Quarantine a flaky test", 300, 450), ("Read PR report (HTML, Allure)", 300, 560),
       ("Run on PR: 3 shards + Cypress", 720, 210), ("Merge reports, flaky gate", 720, 330),
       ("Nightly burn-in x5", 720, 450), ("Quarantine job x3", 720, 560)]
ids = []
for t, x, y in ucs:
    ids.append(p.add(f"ellipse;html=1;whiteSpace=wrap;fillColor={FILL[OURS]};strokeColor={OURS};fontSize=11;", t, x, y, 300, 56))
for i in range(5):
    p.line(qa, ids[i])
p.line(dv, ids[5])
p.line(dv, ids[6])
for i in range(6, 10):
    p.line(ci, ids[i])
pages.append(p)

# ---------- 7. Modules ----------
p = Page("mod", "7 Modules", 1650, 860)
p.title("Modules and classes", "src/ is the framework; tests/ and cypress/ use it")
def cls(name, fields, x, y, w=250, color=OURS):
    return p.table(name, fields, x, y, color, w)
sp = cls("StorefrontPage", ["header, search, cartButton, main", "open(path)  (waitUntil: commit)", "expectCartCount(n)", "searchFor(term)", "productCard(name)"], 40, 100)
pp = cls("ProductPage", ["title, addToBag, breadcrumb", "openProduct(slug)", "add()"], 40, 300)
cd = cls("CartDrawer", ["dialog 'Your Bag'", "line(name), increase, remove", "goToCheckout(), checkoutId()"], 320, 100)
co = cls("CheckoutPage", ["email, continueToPayment", "fillContact, fillAddress", "noGateway, payButton"], 320, 300)
dp = cls("DashboardPage", ["goto(path), saveButton", "expectToast(text)"], 760, 100)
pl = cls("ProductListPage", ["search, gridView", "searchTiles(term), tile(name)"], 620, 300)
pd = cls("ProductDetailPage", ["name, moreActions", "rename(name), delete()"], 900, 300)
od = cls("OrderDetailPage", ["title, fulfillButton", "lineCell(text), fulfillAll()"], 1180, 300)
lg = cls("DashboardLogin", ["login(email, pw)", "expectLoggedIn()"], 1060, 100)
sa = cls("SaleorApi", ["forTests() / asAdmin()", "gql(query, vars)  30 s timeout", "mutate(): throws on errors[]"], 40, 520, 260, DATA)
cat = cls("catalog.ts", ["catalogIds() (cached)", "createProduct(), deleteProduct()"], 320, 520, 250, DATA)
chk = cls("checkout.ts", ["createCheckout()", "completeWithDummyPayment()"], 600, 520, 250, DATA)
fxm = cls("fixtures/index.ts", ["adminApi (worker scope)", "makeProduct + cleanup", "page objects", "consoleErrors (auto)"], 900, 520, 260)
a11 = cls("support/a11y.ts", ["expectNoNewA11yViolations()", "known issues by rule id"], 1200, 520, 260)
flk = cls("scripts/flaky-report.ts", ["analyse(reports): Row[]", "threshold gate, job summary"], 1350, 100, 260)
inh = f"endArrow=block;endFill=0;html=1;strokeColor={GREY};"
for c, par in [(pp, sp), (pl, dp), (pd, dp), (od, dp)]:
    p.add(inh, "", edge=True, src=c, tgt=par)
p.arrow(cat, sa, "")
p.arrow(chk, sa, "", points=[(725, 620), (170, 620)])
p.arrow(fxm, cat, "", points=[(1030, 500), (445, 500)])
p.text("hollow arrow: extends; solid: uses", 1350, 200, 260, 22, 11)
pages.append(p)

# ---------- 8. ERD ----------
p = Page("erd", "8 ERD", 1500, 820)
p.title("Data the tests create and check (Saleor schema, simplified)", "Tables in Saleor's PostgreSQL that fixtures write through the API")
ch = p.table("channel", ["<b>id</b>", "slug (default-channel)", "currency_code (USD)"], 40, 110, EXT, 220)
pt = p.table("product_producttype", ["<b>id</b>", "name ('E2E simple')", "has_variants = false"], 40, 300, EXT, 220)
pr = p.table("product_product", ["<b>id</b>", "<i>product_type_id, category_id</i>", "name, slug (unique per test)", "search_vector, search_index_dirty"], 320, 110, EXT, 260)
pcl = p.table("product_productchannellisting", ["<i>product_id, channel_id</i>", "is_published, visible_in_listings"], 320, 330, EXT, 260)
pv = p.table("product_productvariant", ["<b>id</b>", "<i>product_id</i>", "sku"], 640, 110, EXT, 230)
st = p.table("warehouse_stock", ["<i>variant_id, warehouse_id</i>", "quantity, quantity_allocated"], 640, 290, EXT, 230)
vcl = p.table("product_productvariantchannellisting", ["<i>variant_id, channel_id</i>", "price_amount"], 640, 430, EXT, 260)
ck = p.table("checkout_checkout", ["<b>token</b>", "<i>channel_id</i>", "email, addresses", "shipping_method"], 960, 110, EXT, 230)
cl = p.table("checkout_checkoutline", ["<i>checkout_id, variant_id</i>", "quantity"], 960, 300, EXT, 230)
od = p.table("order_order", ["<b>id</b>, number", "status (unfulfilled, fulfilled)", "user_email, total_gross"], 1240, 110, EXT, 230)
ol = p.table("order_orderline", ["<i>order_id, variant_id</i>", "quantity, quantity_fulfilled"], 1240, 300, EXT, 230)
ff = p.table("order_fulfillment", ["<i>order_id</i>", "tracking_number"], 1240, 450, EXT, 230)
pay = p.table("payment_payment", ["<i>checkout_id / order_id</i>", "gateway (mirumee.payments.dummy)", "charge_status"], 960, 450, EXT, 260)
rel = f"edgeStyle=entityRelationEdgeStyle;html=1;endArrow=ERmandOne;startArrow=ERmany;strokeColor={GREY};"
for a, b in [(pr, pt), (pcl, pr), (pcl, ch), (pv, pr), (st, pv), (vcl, pv), (ck, ch), (cl, ck), (cl, pv), (ol, od), (ff, od), (pay, ck)]:
    p.add(rel, edge=True, src=a, tgt=b)
pages.append(p)

# ---------- 9. States ----------
p = Page("st", "9 State machines", 1500, 780)
p.title("State machines", "Top: a test's status across runs. Bottom: the journey's order in Saleor")
s0 = p.dot(40, 205)
nw = p.state("new test", 100, 190)
sb = p.state("stable", 340, 190, DATA)
fk = p.state("flaky<br>(passed on retry or<br>mixed in burn-in)", 600, 180, EXT, 170, 70)
qn = p.state("quarantined<br>@quarantine:<br>runs, does not block", 880, 180, INFRA, 170, 70)
br = p.state("broken<br>(fails every try)", 600, 330, RED)
p.arrow(s0, nw)
p.arrow(nw, sb, "green 5x burn-in")
p.arrow(sb, fk, "flake seen")
p.arrow(fk, qn, "over 5%")
p.arrow(qn, sb, "root cause fixed,<br>tag removed", dashed=True, points=[(965, 120), (415, 120)])
p.arrow(fk, sb, "fixed under 5%", dashed=True, points=[(685, 290), (415, 290)])
p.arrow(sb, br, "", color=RED, points=[(415, 355)])
p.text("build red until fixed", 790, 345, 160, 20, 10, color=RED)
o0 = p.dot(40, 535)
ckS = p.state("checkout", 100, 520)
un = p.state("UNFULFILLED<br>paid (dummy)", 340, 520)
fu = p.state("FULFILLED<br>tracking set", 600, 520, DATA)
ca = p.state("CANCELED", 340, 650, RED)
p.arrow(o0, ckS)
p.arrow(ckS, un, "checkoutComplete")
p.arrow(un, fu, "dashboard Fulfill")
p.arrow(un, ca, "cancel", color=RED)
p.legend(1200, 440)
pages.append(p)

OUT.parent.mkdir(parents=True, exist_ok=True)
OUT.write_text('<mxfile host="generate_diagrams.py">' + "".join(pg.xml() for pg in pages) + "</mxfile>\n", encoding="utf-8")
print(f"wrote {OUT} ({len(pages)} pages)")
