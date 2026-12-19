export default function Checklist({ tasks, done, onToggle }) {
  if (!tasks.length) return <p>Nenhuma tarefa identificada. Use “Pendência:” no início da linha.</p>
  const count = done.filter(Boolean).length
  return <>
    <strong>{count} de {tasks.length} concluídas</strong>
    <progress aria-label="Progresso das tarefas" value={count} max={tasks.length}/>
    {tasks.map((task, index) => <label className="task" key={index}>
      <input type="checkbox" checked={done[index]} onChange={() => onToggle(index)}/>
      <span>{task}</span>
    </label>)}
  </>
}
