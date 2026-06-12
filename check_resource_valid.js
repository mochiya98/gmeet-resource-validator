#!/usr/bin/env node

'use strict';

const fs = require('fs/promises');
const path = require('path');
const crypto = require('crypto');

const TARGET_DIR = './fixtures';
const BASE_URL = 'https://www.gstatic.com/meet/sounds/';
const EXTENSIONS = new Set(['.mp3', '.ogg']);

function md5(buffer) {
  return crypto.createHash('md5').update(buffer).digest('hex');
}

async function fetchBuffer(url) {
  const res = await fetch(url);

  if (!res.ok) {
    throw new Error(`${res.status} ${res.statusText}`);
  }

  return Buffer.from(await res.arrayBuffer());
}

async function getTargetFiles() {
  const entries = await fs.readdir(TARGET_DIR, { withFileTypes: true });

  return entries
    .filter((entry) => entry.isFile())
    .map((entry) => entry.name)
    .filter((name) => EXTENSIONS.has(path.extname(name).toLowerCase()))
    .sort();
}

async function check(filename) {
  const localPath = path.join(TARGET_DIR, filename);
  const url = BASE_URL + filename;

  const localHash = md5(await fs.readFile(localPath));
  const remoteHash = md5(await fetchBuffer(url));

  return localHash === remoteHash;
}

async function main() {
  const files = await getTargetFiles();

  if (files.length === 0) {
    console.log('NO FILES');
    process.exitCode = 1;
    return;
  }

  let failed = false;

  for (const filename of files) {
    try {
      const ok = await check(filename);

      if (ok) {
        console.log(`OK  ${filename}`);
      } else {
        failed = true;
        console.log(`NG  ${filename}`);
      }
    } catch (err) {
      failed = true;
      console.log(`ERR ${filename} ${err.message}`);
    }
  }

  process.exitCode = failed ? 1 : 0;
}

main().catch((err) => {
  console.error(`ERR ${err.message}`);
  process.exitCode = 1;
});
