#!/usr/bin/python3
"""Root-owned forced SSH command. Only accept a bounded FreeKonkur release."""
import fcntl
import hashlib
import os
from pathlib import Path
import re
import shutil
import subprocess
import sys
import tarfile
import tempfile

ROOT = Path("/opt/free-konkur")
CONFIG = ("deploy/Dockerfile.runtime", "compose.production.yaml")
FILES = {*CONFIG, "package.json", "pnpm-lock.yaml", "pnpm-workspace.yaml"}


def unpack(archive, stage):
    size = 0
    with tarfile.open(archive, "r:gz") as tar:
        for index, entry in enumerate(tar):
            path = Path(entry.name)
            size += entry.size
            if (index >= 30000 or size > 512 * 1024**2 or entry.size < 0
                    or not entry.isfile() or path.is_absolute() or ".." in path.parts
                    or not (str(path) in FILES or path.parts[:1] in (("apps",), ("data",)))):
                raise ValueError("Invalid release archive")
            target = stage / path
            target.parent.mkdir(parents=True, exist_ok=True)
            with target.open("xb") as output:
                shutil.copyfileobj(tar.extractfile(entry), output)
    for name in (*FILES, "apps/web/.next/BUILD_ID", "apps/web/.next/routes-manifest.json",
                 "apps/api/src/server.ts", "data/question.schema.json"):
        if not (stage / name).is_file():
            raise ValueError(f"Missing {name}")


def receive(root, stream):
    header = stream.readline(128)
    match = re.fullmatch(rb"(check|deploy) ([0-9a-f]{40}) ([0-9a-f]{64})\n", header)
    if not match:
        raise ValueError("Invalid release request")
    mode, revision, digest = (field.decode() for field in match.groups())
    with (root / ".deploy.lock").open("a") as lock, tempfile.TemporaryDirectory(dir=root) as tmp:
        fcntl.flock(lock, fcntl.LOCK_EX)
        archive = Path(tmp) / "release.tgz"
        checksum = hashlib.sha256()
        with archive.open("wb") as output:
            while chunk := stream.read(1024**2):
                if output.tell() + len(chunk) > 128 * 1024**2:
                    raise ValueError("Release too large")
                checksum.update(chunk)
                output.write(chunk)
        if checksum.hexdigest() != digest:
            raise ValueError("Release checksum mismatch")
        stage = Path(tmp) / "source"
        unpack(archive, stage)
        for name in CONFIG:
            if (stage / name).read_bytes() != (root / name).read_bytes():
                raise ValueError(f"Review and install {name} on the host first")
        if mode == "deploy":
            release = root / "releases" / revision
            if not release.exists():
                stage.rename(release)
            print(f"Activating {revision}", flush=True)
            with (root / "activation.log").open("w") as log:
                subprocess.run([root / "activate.sh", revision], check=True,
                               stdout=log, stderr=subprocess.STDOUT)
    print(f"{mode} succeeded for {revision}")


if __name__ == "__main__":
    os.umask(0o022)
    receive(ROOT, sys.stdin.buffer)
