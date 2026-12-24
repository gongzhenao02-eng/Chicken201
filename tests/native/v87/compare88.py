"""Compare two visibility scanners on the same baked Godot project."""
import os
from pathlib import Path
import shutil
import subprocess
import tempfile

ROOT = Path(__file__).resolve().parents[3]
V87 = "82ee9a3e3a4aacb16c01abc68054ffd42b283ab8"


def old_script(name):
    return subprocess.check_output(
        ["git", "show", f"{V87}:godot/native87/{name}"], cwd=ROOT
    )


def main():
    project = ROOT / "build/native/app87"
    if not (project / "pack/iris86.res").is_file():
        raise SystemExit("Build the native V88 project first. See compare88.md.")
    with tempfile.TemporaryDirectory(prefix="dku-visibility-") as tmp:
        app = Path(tmp) / "app"
        shutil.copytree(project, app, ignore=shutil.ignore_patterns(".godot"))
        for name in ("iris.gd", "visibility82.gd"):
            shutil.copyfile(ROOT / "godot/native87" / name, app / name)
        baseline = old_script("iris.gd").replace(b"res://visibility82.gd", b"res://visibility87.gd")
        (app / "iris87.gd").write_bytes(baseline)
        (app / "visibility87.gd").write_bytes(old_script("visibility82.gd"))
        shutil.copyfile(Path(__file__).with_suffix(".gd"), app / "compare88.gd")
        env = dict(os.environ, XDG_DATA_HOME=str(Path(tmp) / "profile"))
        result = subprocess.run(
            [os.environ.get("GODOT", "godot"), "--headless", "--path", str(app),
             "--script", "res://compare88.gd", "--quit-after", "10"],
            env=env, stdout=subprocess.PIPE, stderr=subprocess.STDOUT,
            text=True, timeout=180,
        )
        print(result.stdout, end="")
        if (result.returncode or "SMOKE 60 camera turns" not in result.stdout
                or "ERROR:" in result.stdout):
            raise SystemExit("Visibility test failed. Check Godot output above.")


if __name__ == "__main__":
    main()
