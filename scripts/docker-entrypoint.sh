#!/bin/sh
set -eu

npm run prisma:generate
npm run prisma:deploy
exec npm run start
