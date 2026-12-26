import { describe, it, expect } from 'vitest';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

// scripts/ship.sh의 판정 함수와 흐름을 셸 시험으로 확인한다(가짜 저장소·가짜 gh, 네트워크 없음).
// 2026-12-10 cache-bust 대기 조건·브랜치 이름 뽑기 실수가 다시 생기지 않게 CI에서도 돌린다.
const root = fileURLToPath(new URL('../', import.meta.url));
// 평소 10초 안에 끝나지만 컴퓨터가 바쁘면 2분을 넘긴다. 시간이 모자라 끊기면 공식 반영까지 멈추므로 넉넉히 둔다(2026-12-26)
const LIMIT = 300000;
const run = script => {
    const r = spawnSync('bash', [script], {
        cwd: root, encoding: 'utf8', timeout: LIMIT,
        env: { ...process.env, GIT_AUTHOR_NAME: 't', GIT_AUTHOR_EMAIL: 't@t', GIT_COMMITTER_NAME: 't', GIT_COMMITTER_EMAIL: 't@t' },
    });
    expect(r.error, '시간이 모자라 끊겼거나 실행하지 못했다').toBeUndefined();
    return r;
};

describe('ship 스크립트', () => {
    it('판정 함수(scripts/test-ship-lib.sh)', () => {
        const r = run('scripts/test-ship-lib.sh');
        expect(r.stdout + r.stderr).toMatch(/실패 0/);
        expect(r.status).toBe(0);
    }, LIMIT + 10000);
    it('머지(scripts/test-merge-when-green.sh): REST만 쓰고 GraphQL을 부르지 않는다', () => {
        const r = run('scripts/test-merge-when-green.sh');
        expect(r.stdout + r.stderr).toMatch(/실패 0/);
        expect(r.status).toBe(0);
    }, LIMIT + 10000);
    it('흐름(scripts/test-ship-flow.sh)', () => {
        const r = run('scripts/test-ship-flow.sh');
        expect(r.stdout + r.stderr).toMatch(/실패 0/);
        expect(r.status).toBe(0);
    }, LIMIT + 10000);
});
