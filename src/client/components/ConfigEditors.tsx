import { useState } from "react";
import type { AppConfig, ConfigPlayer } from "../../domain";
import { newId } from "../id";
import { Button, Panel } from "./ui";

export function PlayersEditor({
  value,
  onChange,
}: {
  value: AppConfig;
  onChange: (next: AppConfig) => void;
}) {
  const [newName, setNewName] = useState("");

  const addPlayer = () => {
    const name = newName.trim();
    if (!name) return;
    const player: ConfigPlayer = { id: newId(), name };
    onChange({ ...value, players: [...value.players, player] });
    setNewName("");
  };

  const removePlayer = (id: string) => {
    onChange({ ...value, players: value.players.filter((player) => player.id !== id) });
  };

  return (
    <Panel label="Players">
      <div className="panel__rows">
        {value.players.map((player) => (
          <div className="panel__row" key={player.id}>
            <span className="stat-row__name">{player.name}</span>
            <div className="spacer" />
            <Button size="sm" variant="danger-ghost" onClick={() => removePlayer(player.id)}>
              Remove
            </Button>
          </div>
        ))}
        {value.players.length === 0 ? (
          <p className="panel__note">No players yet. Add the people you play with.</p>
        ) : null}
      </div>
      <div className="panel__body">
        <label className="label" htmlFor="newPlayer">
          Add a player
        </label>
        <div className="row">
          <input
            id="newPlayer"
            className="text-input"
            value={newName}
            placeholder="Player name"
            onChange={(event) => setNewName(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") addPlayer();
            }}
          />
          <Button variant="tonal" onClick={addPlayer} disabled={!newName.trim()}>
            Add
          </Button>
        </div>
      </div>
      <p className="panel__note">
        Removing a player only affects future matches — past history keeps their name.
      </p>
    </Panel>
  );
}

export function RulesEditor({
  value,
  onChange,
}: {
  value: AppConfig;
  onChange: (next: AppConfig) => void;
}) {
  const update = (patch: Partial<AppConfig>) => {
    onChange({ ...value, ...patch });
  };

  return (
    <Panel label="Rules">
      <label className="panel__row" htmlFor="minRaise">
        <span className="stat-row__name">Minimum raise</span>
        <div className="spacer" />
        <input
          id="minRaise"
          className="text-input"
          style={{ maxWidth: 120 }}
          type="number"
          inputMode="numeric"
          min={1}
          value={value.minRaise}
          onChange={(event) => update({ minRaise: Math.max(1, Number(event.target.value) || 1) })}
        />
      </label>
      <label className="panel__row" htmlFor="maxBet">
        <span className="stat-row__name">Max bet (all-in)</span>
        <div className="spacer" />
        <input
          id="maxBet"
          className="text-input"
          style={{ maxWidth: 120 }}
          type="number"
          inputMode="numeric"
          min={1}
          value={value.maxBet}
          onChange={(event) => update({ maxBet: Math.max(1, Number(event.target.value) || 1) })}
        />
      </label>
      <label className="panel__row" htmlFor="currency">
        <span className="stat-row__name">Chip label (optional)</span>
        <div className="spacer" />
        <input
          id="currency"
          className="text-input"
          style={{ maxWidth: 120 }}
          value={value.currencyLabel ?? ""}
          placeholder="chips"
          onChange={(event) => update({ currencyLabel: event.target.value })}
        />
      </label>
      <label className="panel__row" htmlFor="simpleMode">
        <span className="stat-row__name">Simple mode</span>
        <div className="spacer" />
        <input
          id="simpleMode"
          type="checkbox"
          checked={value.simpleMode ?? false}
          onChange={(event) => update({ simpleMode: event.target.checked })}
        />
      </label>
      <p className="panel__note">
        New matches record only what each loser paid and what each winner won, with no betting
        rounds.
      </p>
    </Panel>
  );
}
