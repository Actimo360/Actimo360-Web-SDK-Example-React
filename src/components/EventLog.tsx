import type { LogEntry } from '../types';

export function EventLog({ entries }: { entries: LogEntry[] }) {
	if (entries.length === 0) {
		return <p className="none log">Nothing yet. Events from every Help Center land here.</p>;
	}
	return (
		<div className="log">
			{entries.map((entry) => (
				<div key={entry.id} className={`line ${entry.tone}`}>
					<span className="time">{entry.time}</span>
					<span className="source" title={entry.source}>
						{entry.source}
					</span>
					<span className="message">{entry.message}</span>
				</div>
			))}
		</div>
	);
}
