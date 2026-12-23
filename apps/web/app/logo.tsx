export function Logo() {
  return (
    <picture>
      <source media="(max-width: 820px)" srcSet="/icon.svg" />
      <img src="/freekonkur.svg" width={186} height={32} alt="FreeKonkur" />
    </picture>
  );
}
