export default function FigurePortrait({ figure }) {
  const initials = figure.name
    .trim()
    .split(/\s+/)
    .slice(-2)
    .map((word) => word[0])
    .join("")
    .toLocaleUpperCase("vi");
  return (
    <span className="figure-seal" aria-hidden="true">
      <span>{initials}</span>
      {figure.portraitUrl && (
        <img
          key={figure.portraitUrl}
          src={figure.portraitUrl}
          alt=""
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={(event) => {
            event.currentTarget.hidden = true;
          }}
        />
      )}
    </span>
  );
}
