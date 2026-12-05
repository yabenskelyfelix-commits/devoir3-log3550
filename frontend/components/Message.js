// Message de succès (vert) ou d'erreur (rouge), annoncé aux lecteurs d'écran.
export default function Message({ type, children }) {
  if (!children) return null;

  const estErreur = type === "erreur";
  return (
    <p
      role={estErreur ? "alert" : "status"}
      className={
        "rounded-md border px-4 py-3 text-sm " +
        (estErreur
          ? "border-red-300 bg-red-50 text-red-800"
          : "border-green-300 bg-green-50 text-green-800")
      }
    >
      {children}
    </p>
  );
}
