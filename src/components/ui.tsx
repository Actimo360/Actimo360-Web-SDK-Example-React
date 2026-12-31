import { useEffect, useState, type ReactNode } from 'react';
import type { HelpCenterState } from '@actimo360/web-sdk';

export function Card({
	title,
	actions,
	children
}: {
	title: string;
	actions?: ReactNode;
	children: ReactNode;
}) {
	return (
		<section className="card">
			<header>
				<h2>{title}</h2>
				<span className="spacer" />
				{actions}
			</header>
			<div className="body">{children}</div>
		</section>
	);
}

/**
 * Text input that only reports a change once the user has finished: on blur, or on Enter.
 * Committing on every keystroke would build a new Help Center for every letter of a tree id.
 */
export function TextField({
	label,
	value,
	onCommit,
	placeholder,
	hint,
	problem,
	secret
}: {
	label: string;
	value: string;
	onCommit: (value: string) => void;
	placeholder?: string;
	hint?: string;
	problem?: string;
	secret?: boolean;
}) {
	const [draft, setDraft] = useState(value);
	useEffect(() => setDraft(value), [value]);
	const commit = () => {
		if (draft !== value) onCommit(draft);
	};
	return (
		<div className="field">
			<label>{label}</label>
			<input
				type={secret ? 'password' : 'text'}
				value={draft}
				placeholder={placeholder}
				spellCheck={false}
				autoComplete="off"
				onChange={(event) => setDraft(event.target.value)}
				onBlur={commit}
				onKeyDown={(event) => {
					if (event.key === 'Enter') event.currentTarget.blur();
					if (event.key === 'Escape') setDraft(value);
				}}
			/>
			{problem ? <span className="hint bad">{problem}</span> : null}
			{!problem && hint ? <span className="hint">{hint}</span> : null}
		</div>
	);
}

/** A dropdown for a setting with a fixed list of values. */
export function Choice<T extends string>({
	label,
	value,
	options,
	onChange,
	hint
}: {
	label: string;
	value: T;
	options: readonly { value: T; label: string }[];
	onChange: (value: T) => void;
	hint?: string;
}) {
	return (
		<div className="field">
			<label>{label}</label>
			<select value={value} onChange={(event) => onChange(event.target.value as T)}>
				{options.map((option) => (
					<option key={option.value} value={option.value}>
						{option.label}
					</option>
				))}
			</select>
			{hint ? <span className="hint">{hint}</span> : null}
		</div>
	);
}

export function JsonField({
	label,
	value,
	onCommit,
	placeholder,
	problem
}: {
	label: string;
	value: string;
	onCommit: (value: string) => void;
	placeholder?: string;
	problem?: string;
}) {
	const [draft, setDraft] = useState(value);
	useEffect(() => setDraft(value), [value]);
	return (
		<div className="field">
			<label>{label}</label>
			<textarea
				value={draft}
				placeholder={placeholder}
				spellCheck={false}
				rows={3}
				onChange={(event) => setDraft(event.target.value)}
				onBlur={() => {
					if (draft !== value) onCommit(draft);
				}}
			/>
			{problem ? <span className="hint bad">{problem}</span> : null}
		</div>
	);
}

export function Check({
	label,
	checked,
	onChange
}: {
	label: string;
	checked: boolean;
	onChange: (checked: boolean) => void;
}) {
	return (
		<label className="check">
			<input
				type="checkbox"
				checked={checked}
				onChange={(event) => onChange(event.target.checked)}
			/>
			{label}
		</label>
	);
}

const STATE_TEXT: Record<HelpCenterState, string> = {
	idle: 'idle',
	loading: 'loading',
	ready: 'ready',
	destroyed: 'destroyed'
};

export function StateBadge({ state, failed }: { state: HelpCenterState; failed: boolean }) {
	const tone = failed ? 'error' : state === 'ready' ? 'ready' : state === 'loading' ? 'loading' : '';
	return <span className={`badge ${tone}`}>{failed ? 'error' : STATE_TEXT[state]}</span>;
}

export function Message({
	tone,
	children
}: {
	tone: 'bad' | 'warn' | 'info';
	children: ReactNode;
}) {
	return (
		<div className={`message ${tone}`} role={tone === 'bad' ? 'alert' : undefined}>
			{children}
		</div>
	);
}
