_: {
  settings = {
    # treefmt formats alone: the linters run in tasks of their own, the
    # root's lint and lint-shellcheck among them. A tracked file no
    # formatter claims and no exclude names fails the check: a new file
    # type is decided in the change that adds it.
    on-unmatched = "fatal";

    # What no formatter owns, each with its reason.
    excludes = [
      # Prose: no formatter here rewraps it.
      "*.md"
      # Written by devenv in its own layout.
      "*.lock"
      # timber-action's two licences, each licence's text as its steward
      # gives it, with MadSwan LLC's copyright line in LICENSE-MIT
      # (each-tool-is-licensed-mit-or-apache-2-0;
      # each-tools-copyright-line-names-madswan-llc).
      "LICENSE-MIT"
      "LICENSE-APACHE"
      # Git's own list of what it ignores.
      ".gitignore"
      # Empty markers that keep OpenSpec's directories in the tree.
      "*.gitkeep"
      # Caches.
      ".devenv/**"
      ".moon/cache/**"
    ];

    formatter = {
      deadnix = {
        pipeline = "nix";
        priority = 1;
      };
      nixfmt = {
        pipeline = "nix";
        priority = 2;
      };
      # .prototools is TOML under a name with no extension.
      taplo.includes = [ ".prototools" ];
    };
  };

  programs = {
    deadnix.enable = true;
    nixfmt.enable = true;
    shfmt = {
      enable = true;
      indent_size = 2;
    };
    taplo.enable = true;
    yamlfmt = {
      enable = true;
      settings.formatter = {
        type = "basic";
        retain_line_breaks_single = true;
      };
    };
  };
}
