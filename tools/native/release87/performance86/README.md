# V86 分区加载在 V87 中的复测

在网页包根目录运行 `node Start-DKU.cjs`。打开本机地址，按 M 从出生点跳到田径场，再去西溪步道。首次进入一个区域时查看分片请求及加载提示，等待远景出现后沿原路返回。浏览器显示「离线包已校验」后再断网复查。

在 Chicken201 仓库根目录运行 `bash tools/native/verify87.sh` 可重建并检查模型、碰撞和离线数据。完成构建后可单独运行以下命令。

```sh
python3 tools/native/regions86.py verify
node tests/native/v87/verifyregions.mjs
node tests/native/v87/walls86.mjs
node tests/native/v87/proof84.mjs
```

39 个分片包括公共模型和 38 个区域。分区加载减少首次进入时所需的数据，完整游览后仍会保留已经加载的区域。
