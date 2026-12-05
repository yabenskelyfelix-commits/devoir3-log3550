// Champ de formulaire accessible : label relié au champ, message d'erreur annoncé.
// Les autres propriétés (type, value, onChange, min...) sont passées à l'input.
export default function Champ({ id, label, erreur, children, ...proprietes }) {
  const idErreur = `${id}-erreur`;
  const classes =
    "w-full rounded-md border px-3 py-2 focus:outline-2 focus:outline-indigo-600 " +
    (erreur ? "border-red-600" : "border-slate-400");

  return (
    <div>
      <label htmlFor={id} className="mb-1 block font-medium text-slate-800">
        {label}
      </label>
      {children ? (
        // Pour une liste déroulante : <Champ ...><option>...</option></Champ>
        <select id={id} aria-invalid={Boolean(erreur)} aria-describedby={idErreur} className={classes + " bg-white"} {...proprietes}>
          {children}
        </select>
      ) : (
        <input id={id} aria-invalid={Boolean(erreur)} aria-describedby={idErreur} className={classes} {...proprietes} />
      )}
      <p id={idErreur} className="mt-1 min-h-5 text-sm text-red-700">
        {erreur}
      </p>
    </div>
  );
}
