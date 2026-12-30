# An ephemeral ARM64 NixOS guest. Unkernel supplies the kernel and stage 1.
{ lib, modulesPath, pkgs, ... }:
{
  imports = [ (modulesPath + "/profiles/minimal.nix") ];
  nixpkgs.hostPlatform = "aarch64-linux";
  system.stateVersion = "26.05";
  networking = {
    hostName = "ahimsa-website";
    useDHCP = false;
    enableIPv6 = false;
    firewall.enable = false;
  };

  boot = {
    kernel.enable = false;
    initrd.enable = false;
    loader.grub.enable = false;
    modprobeConfig.enable = false;
    nixStoreMountOpts = [ "nodev" "nosuid" ];
  };
  fileSystems."/" = {
    device = "overlay";
    fsType = "overlay";
    options = [ "noauto" ];
  };
  system.build.installBootLoader = "${pkgs.coreutils}/bin/true";
  system.switch.enable = false;
  console.enable = false;
  powerManagement.enable = false;
  services.udev.enable = false;
  services.lvm.enable = false;
  services.timesyncd.enable = false;
  security.audit.enable = false;
  environment.etc."sysctl.d/55-nixos-aslr-entropy.conf".enable = false;

  # The homepage commands run as a normal user. Nix builds stay separate.
  users.users.brenoslivio = {
    isNormalUser = true;
    uid = 1000;
    home = "/home/brenoslivio";
    createHome = true;
    shell = pkgs.bash;
  };
  nix.enable = false;
  environment.systemPackages = lib.mkForce (with pkgs; [
    bash coreutils findutils nix.out fastfetch-unwrapped
  ]);
  systemd.defaultUnit = "website.target";
  systemd.targets.website = {
    description = "Browser build environment";
    unitConfig.DefaultDependencies = false;
    requires = [ "website.service" ];
  };
  systemd.services.website = {
    description = "Unkernel local process transport";
    unitConfig.DefaultDependencies = false;
    path = [ "/run/current-system/sw" "/usr" ];
    serviceConfig = {
      ExecStart = "/usr/bin/kwbox tty serve";
      StandardOutput = "tty";
      StandardError = "inherit";
    };
  };
}
