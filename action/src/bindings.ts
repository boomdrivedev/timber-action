// timber's bindings for the run, the config.toml under the run's
// XDG_CONFIG_HOME: the store's registry, the job's workflow identity as
// the signer, and each credential's file. It holds no [landing], so timber
// takes the landing from the checkout: sluice where HEAD holds
// .config/sluice.toml, else a plain branch, with the remote origin. A
// push's bindings hold the store's registry alone: `timber push --left`
// binds no landing, signs nothing and reads no credential.

export interface Bindings {
  /** `<host>/<root>`. */
  readonly registry: string;
  readonly signer: string;
  /** Each credential's name and its file's absolute path. */
  readonly credentials: Readonly<Record<string, string>>;
}

/** A TOML basic string, escaped. */
export function tomlString(value: string): string {
  let escaped = "";
  for (const character of value) {
    const code = character.codePointAt(0) ?? 0;
    if (character === '"') escaped += '\\"';
    else if (character === "\\") escaped += "\\\\";
    else if (character === "\b") escaped += "\\b";
    else if (character === "\t") escaped += "\\t";
    else if (character === "\n") escaped += "\\n";
    else if (character === "\f") escaped += "\\f";
    else if (character === "\r") escaped += "\\r";
    else if (code < 0x20 || code === 0x7f) escaped += `\\u${code.toString(16).padStart(4, "0")}`;
    else escaped += character;
  }
  return `"${escaped}"`;
}

/** The text of timber's config.toml for the run. */
export function renderBindings(bindings: Bindings): string {
  const lines = [
    "# timber's bindings for one run of timber-action, removed when the run ends.",
    "",
    "[store]",
    `registry = ${tomlString(bindings.registry)}`,
    "",
    "[signing]",
    `signer = ${tomlString(bindings.signer)}`,
    'workflow = "github-actions"',
  ];
  const credentials = Object.entries(bindings.credentials);
  if (credentials.length > 0) {
    lines.push("", "[credentials]");
    for (const [name, path] of credentials) lines.push(`${tomlString(name)} = ${tomlString(path)}`);
  }
  return `${lines.join("\n")}\n`;
}

/** The text of timber's config.toml for a push: the store's registry alone. */
export function renderStoreBindings(registry: string): string {
  const lines = [
    "# timber's bindings for one push of timber-action, removed when the push ends.",
    "",
    "[store]",
    `registry = ${tomlString(registry)}`,
  ];
  return `${lines.join("\n")}\n`;
}
