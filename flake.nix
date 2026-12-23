{
  description = "Build and preview breno.science and its Typst CVs";

  inputs.nixpkgs.url = "github:NixOS/nixpkgs/nixos-unstable";
  # Pages supplies a dated copy from the full checkout before entering the sandbox.
  inputs.sitemap = { url = "path:./sitemap.xml"; flake = false; };

  outputs = { self, nixpkgs, sitemap }:
    let
      inherit (nixpkgs) lib;
      forSystems = lib.genAttrs [ "x86_64-linux" "aarch64-linux" "aarch64-darwin" ];
      perSystem = forSystems (system:
        let
          pkgs = nixpkgs.legacyPackages.${system};
          typst = pkgs.typst.withPackages (p: [ p.heroic_0_1_2 p.metalogo_1_2_0 ]);
          tools = with pkgs; [ bash coreutils findutils gnused python3 ];
          # Only CV inputs should invalidate the PDFs, even across Git commits.
          cvSrc = lib.fileset.toSource {
            root = ./capybara;
            fileset = lib.fileset.unions [ ./capybara/src ./capybara/data ];
          };
          version = builtins.substring 0 16 (builtins.hashString "sha256"
            "${cvSrc}:${pkgs.typst.version}");
          compile = name: pkgs.runCommand name { nativeBuildInputs = [ typst ]; } ''
            mkdir "$out"
            typst compile --root ${cvSrc} --ignore-system-fonts \
              --input cv-link-version=${version} \
              ${cvSrc}/src/${name}.typ "$out/${name}.pdf"
          '';
          cv = compile "cv";
          cv-short = compile "cv-short";
          website = pkgs.runCommand "breno.science" {
            nativeBuildInputs = tools;
            SOURCE_DATE_EPOCH = toString (self.lastModified or 1);
          } ''
            cd ${self}
            bash capybara/scripts/build.sh \
              ${cv}/cv.pdf ${cv-short}/cv-short.pdf ${version} ${sitemap} "$out"
          '';
          app = name: description: text: {
            type = "app";
            meta = { inherit description; };
            program = lib.getExe (pkgs.writeShellApplication { inherit name text; });
          };
        in {
          packages = { inherit cv cv-short website; default = website; };
          apps = {
            default = app "serve-site" "Serve the built website on localhost" ''
              exec ${pkgs.python3}/bin/python3 ${./capybara/scripts/serve.py} ${website} "$@"
            '';
            cv = app "preview-cvs" "Compile both local preview PDFs" ''
              for name in cv cv-short; do
                ${typst}/bin/typst compile --root capybara --ignore-system-fonts \
                  "capybara/src/$name.typ" "capybara/$name.pdf"
              done
            '';
            build = app "build-site" "Stage the site with Git dates in _site/" ''
              export PATH=${lib.makeBinPath (tools ++ [ pkgs.gitMinimal ])}:$PATH
              bash capybara/scripts/build.sh ${cv}/cv.pdf ${cv-short}/cv-short.pdf ${version}
            '';
          };
          devShells.default = pkgs.mkShellNoCC { packages = tools ++ [ typst pkgs.gitMinimal ]; };
          # The site build validates HTML and hashes. Also check the links inside the PDFs.
          checks.website = pkgs.runCommand "check-website" {
            nativeBuildInputs = [ pkgs.poppler-utils ];
          } ''
            cd ${website}/capybara
            pdfinfo -url cv.pdf | grep -F 'https://breno.science/capybara/cv-short.pdf?v=${version}'
            pdfinfo -url cv-short.pdf | grep -F 'https://breno.science/capybara/cv.pdf?v=${version}'
            touch "$out"
          '';
        });
    in lib.genAttrs [ "packages" "apps" "devShells" "checks" ]
      (key: forSystems (system: perSystem.${system}.${key}));
}
