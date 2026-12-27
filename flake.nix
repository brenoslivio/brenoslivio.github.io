{
  description = "Build and preview breno.science, the CVs and media coverage";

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
          # Only document inputs should invalidate the PDFs, even across Git commits.
          cvSrc = lib.fileset.toSource {
            root = ./capybara;
            fileset = lib.fileset.unions [ ./capybara/src ./capybara/data ];
          };
          version = builtins.substring 0 16 (builtins.hashString "sha256"
            "${cvSrc}:${pkgs.typst.version}");
          compile = name: inputs: pkgs.runCommand name { nativeBuildInputs = [ typst ]; } ''
            mkdir "$out"
            typst compile --root ${cvSrc} --ignore-system-fonts ${inputs} \
              ${cvSrc}/src/${name}.typ "$out/${name}.pdf"
          '';
          media-coverage = compile "media-coverage" "";
          cvInput = "--input cv-link-version=${version}";
          mediaInput = "--input media-link-version=$(sha256sum ${media-coverage}/media-coverage.pdf | cut -c1-16)";
          cv = compile "cv" "${cvInput} ${mediaInput}";
          cv-short = compile "cv-short" cvInput;
          pdfArgs = "${cv}/cv.pdf ${cv-short}/cv-short.pdf ${media-coverage}/media-coverage.pdf ${version}";
          website = pkgs.runCommand "breno.science" {
            nativeBuildInputs = tools;
            SOURCE_DATE_EPOCH = toString (self.lastModified or 1);
          } ''
            cd ${self}
            bash capybara/scripts/build.sh ${pdfArgs} ${sitemap} "$out"
          '';
          app = name: description: text: {
            type = "app";
            meta = { inherit description; };
            program = lib.getExe (pkgs.writeShellApplication { inherit name text; });
          };
        in {
          packages = { inherit cv cv-short media-coverage website; default = website; };
          apps = {
            default = app "serve-site" "Serve the built website on localhost" ''
              exec ${pkgs.python3}/bin/python3 ${./capybara/scripts/serve.py} ${website} "$@"
            '';
            cv = app "preview-cvs" "Compile the CVs and media coverage PDF" ''
              for name in cv cv-short media-coverage; do
                ${typst}/bin/typst compile --root capybara --ignore-system-fonts \
                  "capybara/src/$name.typ" "capybara/$name.pdf"
              done
            '';
            build = app "build-site" "Stage the site with Git dates in _site/" ''
              export PATH=${lib.makeBinPath (tools ++ [ pkgs.gitMinimal ])}:$PATH
              bash capybara/scripts/build.sh ${pdfArgs}
            '';
          };
          devShells.default = pkgs.mkShellNoCC { packages = tools ++ [ typst pkgs.gitMinimal ]; };
          # The site build validates HTML and hashes. Also check the links inside the PDFs.
          checks.website = pkgs.runCommand "check-website" {
            nativeBuildInputs = [ pkgs.poppler-utils ];
          } ''
            cd ${website}/capybara
            pdfinfo -url cv.pdf | grep -F 'https://breno.science/capybara/cv-short.pdf?v=${version}'
            media_hash=$(sha256sum media-coverage.pdf | cut -c1-16)
            pdfinfo -url cv.pdf | grep -F "https://breno.science/capybara/media-coverage.pdf?v=$media_hash"
            pdfinfo -url cv-short.pdf | grep -F 'https://breno.science/capybara/cv.pdf?v=${version}'
            if pdfinfo -url cv-short.pdf | grep -F 'media-coverage.pdf'; then
              echo "Only the full CV should link to media coverage" >&2
              exit 1
            fi
            touch "$out"
          '';
        });
    in lib.genAttrs [ "packages" "apps" "devShells" "checks" ]
      (key: forSystems (system: perSystem.${system}.${key}));
}
