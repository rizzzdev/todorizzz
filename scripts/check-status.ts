import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

interface StageDefinition {
	number: number;
	name: string;
	requiredFiles: string[];
}

const STAGE_DEFINITIONS: ReadonlyArray<StageDefinition> = [
	{
		number: 1,
		name: 'Discovery & Scope',
		requiredFiles: ['SPEC.md', 'STATUS.md']
	},
	{
		number: 2,
		name: 'Project Scaffolding & Prisma Schema Contract',
		requiredFiles: [
			'prisma/schema.prisma',
			'prisma.config.ts',
			'src/lib/db/generated/client.d.ts',
			'src/lib/db/client.ts',
			'src/lib/db/index.ts',
			'src/lib/components/atoms/index.ts',
			'src/lib/components/molecules/index.ts',
			'src/lib/components/organisms/index.ts',
			'src/lib/components/index.ts',
			'src/lib/adapters/types.ts',
			'src/lib/adapters/index.ts'
		]
	},
	{
		number: 3,
		name: 'UI/UX Prototyping',
		requiredFiles: [
			'src/routes/+layout.ts',
			'src/lib/container.ts',
			'src/lib/adapters/prototype.ts',
			'src/lib/adapters/index.ts',
			'src/lib/components/index.ts',
			'src/lib/modules/index.ts',
			'src/routes/matrix/+page.svelte',
			'src/routes/tasks/+page.svelte',
			'src/routes/archive/+page.svelte',
			'src/routes/settings/+page.svelte',
			'src/routes/auth/login/+page.svelte'
		]
	},
	{
		number: 4,
		name: 'Domain & Ports Setup',
		requiredFiles: [
			'prisma/schema.prisma',
			'prisma/seed.ts',
			'src/lib/server/env.schema.ts',
			'src/lib/errors/index.ts',
			'src/lib/types/pagination.ts',
			'src/lib/security/bun-hasher.adapter.ts',
			'src/lib/adapters/tasks/prisma-task.adapter.ts',
			'src/lib/adapters/attachments/prisma-attachment.adapter.ts',
			'src/lib/adapters/auth/prisma-auth.adapter.ts',
			'src/lib/adapters/storage/disk-file.adapter.ts',
			'src/lib/adapters/lifecycle/server-task-lifecycle.adapter.ts',
			'src/lib/adapters/production.ts',
			'src/lib/adapters/index.ts',
			'src/lib/container.ts'
		]
	},
	{
		number: 5,
		name: 'Fullstack Wiring',
		requiredFiles: [
			'src/hooks.server.ts',
			'src/lib/server/logger.ts',
			'src/lib/server/rate-limiter.ts',
			'src/routes/api/health/+server.ts',
			'src/routes/uploads/[...file]/+server.ts',
			'src/lib/shared/runes/task-poller.svelte.ts',
			'src/routes/+layout.server.ts',
			'src/routes/+page.server.ts',
			'src/routes/matrix/+page.server.ts',
			'src/routes/tasks/+page.server.ts',
			'src/routes/tasks/[id]/+page.server.ts',
			'src/routes/archive/+page.server.ts',
			'src/routes/settings/+page.server.ts',
			'src/routes/auth/login/+page.server.ts',
			'src/routes/auth/register/+page.server.ts'
		]
	},
	{
		number: 6,
		name: 'Resilience Testing',
		requiredFiles: ['scripts/resilience-audit.ts']
	},
	{
		number: 7,
		name: 'Deployment',
		requiredFiles: [
			'Dockerfile',
			'docker-compose.yml',
			'.dockerignore',
			'DEPLOYMENT.md',
			'.env.production.example',
			'.github/workflows/ci.yml'
		]
	}
];

interface ParsedStage {
	number: number;
	name: string;
	isDone: boolean;
	rawHeader: string;
}

function parseStatusMd(content: string): ParsedStage[] {
	const lines: string[] = content.split('\n');
	const results: ParsedStage[] = [];

	const stageRegex = /^###\s+Stage\s+(\d+):\s+([^—\-]+)\s+[—\-]\s+\[(x|X|\s)\]\s+(SELESAI|BELUM)/;

	for (const line of lines) {
		const match = stageRegex.exec(line.trim());
		if (match !== null) {
			const stageNum = parseInt(match[1], 10);
			const stageName = match[2].trim();
			const mark = match[3].trim().toLowerCase();
			results.push({
				number: stageNum,
				name: stageName,
				isDone: mark === 'x',
				rawHeader: line.trim()
			});
		}
	}

	return results;
}

function main(): void {
	const args: string[] = process.argv.slice(2);
	const targetStageArg: string | undefined = args[0];

	const statusFilePath = resolve(process.cwd(), 'STATUS.md');
	if (!existsSync(statusFilePath)) {
		console.error('❌ ERROR: STATUS.md not found at project root!');
		process.exit(1);
	}

	const content = readFileSync(statusFilePath, 'utf-8');
	const parsedStages = parseStatusMd(content);

	if (targetStageArg === undefined) {
		console.log('📊 Project Status Overview:');
		for (const stage of parsedStages) {
			const symbol = stage.isDone ? '✅ [x] SELESAI' : '⏳ [ ] BELUM';
			console.log(`  Stage ${stage.number}: ${stage.name} -> ${symbol}`);
		}
		process.exit(0);
	}

	const targetStageNumber = parseInt(targetStageArg, 10);
	if (isNaN(targetStageNumber) || targetStageNumber < 1 || targetStageNumber > 7) {
		console.error(
			`❌ ERROR: Invalid stage number: "${targetStageArg}". Must be an integer between 1 and 7.`
		);
		process.exit(1);
	}

	console.log(`\n🔍 Verifying Stage ${targetStageNumber} Definition of Done (DoD)...`);

	// Check preceding stages
	for (let i = 1; i < targetStageNumber; i++) {
		const prev = parsedStages.find((s) => s.number === i);
		if (!prev || !prev.isDone) {
			console.error(
				`❌ Precondition Failed: Preceding Stage ${i} is not marked [x] SELESAI in STATUS.md!`
			);
			process.exit(1);
		}
	}

	// Check target stage
	const targetStage = parsedStages.find((s) => s.number === targetStageNumber);
	if (!targetStage) {
		console.error(`❌ Stage ${targetStageNumber} entry not found in STATUS.md!`);
		process.exit(1);
	}

	if (!targetStage.isDone) {
		console.error(
			`❌ Stage ${targetStageNumber} (${targetStage.name}) is NOT marked [x] SELESAI in STATUS.md!`
		);
		process.exit(1);
	}

	// Check required files
	const stageDef = STAGE_DEFINITIONS.find((d) => d.number === targetStageNumber);
	if (stageDef && stageDef.requiredFiles.length > 0) {
		for (const file of stageDef.requiredFiles) {
			const absPath = resolve(process.cwd(), file);
			if (!existsSync(absPath)) {
				console.error(`❌ Missing Required Artifact for Stage ${targetStageNumber}: ${file}`);
				process.exit(1);
			}
		}
	}

	// Verify Port Parity for Stage 6+
	if (targetStageNumber >= 6) {
		const normalizedContent = content.replace(/\r\n/g, '\n');
		const tableHeaderMatch = /## Port Parity Registry[^\n]*\n([\s\S]*?)(?=\n## |$)/.exec(
			normalizedContent
		);
		if (!tableHeaderMatch) {
			console.error('❌ Missing Port Parity Registry in STATUS.md!');
			process.exit(1);
		}

		const registrySection = tableHeaderMatch[1];
		const rows = registrySection
			.split('\n')
			.map((l) => l.trim())
			.filter((l) => l.startsWith('|') && !l.includes('Port Interface') && !l.includes(':---'));

		if (rows.length === 0) {
			console.error('❌ Port Parity Registry has no entries in STATUS.md!');
			process.exit(1);
		}

		for (const row of rows) {
			const cols = row
				.split('|')
				.map((c) => c.trim())
				.filter((c) => c.length > 0);
			if (cols.length >= 4) {
				const port = cols[0];
				const parity = cols[3];
				if (parity.includes('❌') || parity.includes('⬜') || !parity.includes('✅')) {
					console.error(
						`❌ Port Parity Failed for ${port}: Parity column is "${parity}" (expected ✅)`
					);
					process.exit(1);
				}
			}
		}
		console.log(`✅ Port Parity Verified: All ${rows.length} ports have 100% parity (✅).`);
	}

	console.log(
		`✅ Stage ${targetStageNumber} (${targetStage.name}) VERIFIED! All DoD criteria satisfied.\n`
	);
	process.exit(0);
}

main();
