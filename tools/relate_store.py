"""Create or inspect the native Relate store from the browser's catalog."""
import argparse
import json
from pathlib import Path
import subprocess
import tempfile

import relate

ROOT = Path(__file__).resolve().parents[1]
DEFAULT = ROOT / "docs" / "catalog.rl"
COUNT = "MATCH (c:Curso) RETURN count(c) AS total"
EDGES = "MATCH (c:Curso)-[:EXIGE]->(p:Curso) RETURN c.id AS course, p.id AS prerequisite"
PATHS = """MATCH p=(c:Curso)-[:EXIGE*1..12]->(r:Curso {id:$id})
RETURN c.nome AS course, [n IN nodes(p) | n.nome] AS chain"""


def source_catalog():
    return json.loads(subprocess.check_output([
        "node", "--input-type=module", "-e",
        "import {catalog} from './docs/data.js'; console.log(JSON.stringify(catalog))",
    ], cwd=ROOT, text=True))


def build(target):
    courses = source_catalog()
    target.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(dir=target.parent) as temp:
        output = Path(temp) / "catalog.rl"
        db = relate.connect(str(output))
        try:
            for c in courses:
                db.execute("CREATE (:Curso {id:$id,nome:$name,creditos:$credits,oferta:$offering})",
                           {key: c[key] for key in ("id", "name", "credits", "offering")})
            for c in courses:
                for p in c["requires"]:
                    db.execute("MATCH (a:Curso {id:$a}), (b:Curso {id:$b}) CREATE (a)-[:EXIGE]->(b)",
                               {"a": c["id"], "b": p})
        finally:
            db.close()
        output.replace(target)
    verify(target, courses)


def read_store(path):
    if not path.is_file():
        raise FileNotFoundError(path)
    db = relate.connect(str(path), read_only=True)
    try:
        count = db.execute(COUNT).single()["total"]
        edges = {(row["course"], row["prerequisite"]) for row in db.execute(EDGES)}
        paths = [list(reversed(row["chain"])) for row in db.execute(PATHS, {"id": "CI"})]
        return count, edges, paths
    finally:
        db.close()


def verify(path, courses):
    count, edges, paths = read_store(path)
    expected = {(c["id"], p) for c in courses for p in c["requires"]}
    if count != len(courses) or edges != expected:
        raise ValueError("Persistent graph does not match the demo catalog")
    if ["Controle I", "Controle II", "Integração de Sistemas", "Projeto Final"] not in paths:
        raise ValueError("Expected prerequisite chain is missing")
    print(f"{count} courses, {len(edges)} prerequisite links")
    for chain in sorted(paths, key=len):
        print(" -> ".join(chain))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("action", choices=["build", "inspect", "verify"])
    parser.add_argument("--file", type=Path, default=DEFAULT)
    args = parser.parse_args()
    if args.action == "build":
        build(args.file.resolve())
    elif args.action == "verify":
        verify(args.file.resolve(), source_catalog())
    else:
        count, edges, paths = read_store(args.file.resolve())
        print(f"{count} courses, {len(edges)} prerequisite links")
        for chain in sorted(paths, key=len):
            print(" -> ".join(chain))
