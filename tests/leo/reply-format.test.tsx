import { fireEvent,render,screen } from '@testing-library/react'
import { describe,expect,it } from 'vitest'
import { TutorReply } from '@/components/views/tutor-reply'
import { buildTutorSystemPrompt } from '@/lib/ai/tutor-runtime'
import { formatTutorMarkdown,parseTutorCheck,parseTutorFlow } from '@/lib/leo/core/reply-format'

const flow=['```leo-flow','Temperature sensor | Measures the room','Controller | Compares the measurement with the set point','Relay | Sends power to the heater','```'].join('\n')
const quiz=['```leo-check','Which component compares the input to the set point?','Sensor','Controller','Relay','2 | The controller makes the decision using the sensor reading.','```'].join('\n')

describe('LEO teaching cards',()=>{
  it('formats older answers into headings while leaving code untouched',()=>{
    const markdown='A short answer.\nMeaning\nDefinition\n\n```txt\nExample\n```'
    const formatted=formatTutorMarkdown(markdown)
    expect(formatted).toContain('### Meaning')
    expect(formatted).toContain('```txt\nExample\n```')
    render(<TutorReply content={markdown} streaming={false}/>)
    expect(screen.getByRole('heading',{name:'Meaning',level:3})).toBeInTheDocument()
  })
  it('renders a grammatical, ordered flow rather than a raw code block',()=>{
    render(<TutorReply content={flow} streaming={false}/>)
    expect(screen.getByRole('figure',{name:'Concept flow'})).toHaveTextContent('Controller')
    expect(screen.getAllByRole('listitem')).toHaveLength(3)
  })
  it('reveals feedback only after the student picks a real choice',()=>{
    render(<TutorReply content={quiz} streaming={false}/>)
    expect(screen.queryByText(/controller makes the decision/i)).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button',{name:/relay/i}))
    expect(screen.getByRole('status')).toHaveTextContent('Not quite')
    fireEvent.click(screen.getByRole('button',{name:/controller/i}))
    expect(screen.getByRole('status')).toHaveTextContent('Correct.')
  })
  it('uses a real header table and limits model imagery',()=>{
    render(<TutorReply content={'| Device | Role |\n| --- | --- |\n| MCU | Control |\n\n![external](https://example.test/image.png)'} streaming={false}/>)
    expect(screen.getByRole('columnheader',{name:'Device'})).toBeInTheDocument()
    expect(screen.queryByRole('img')).not.toBeInTheDocument()
  })
  it('does not prematurely show a malformed card or reveal the answer while streaming',()=>{
    render(<TutorReply content={quiz} streaming/>)
    expect(screen.getByText('Preparing a study card…')).toBeInTheDocument()
    expect(screen.queryByRole('button',{name:/controller/i})).not.toBeInTheDocument()
    expect(parseTutorFlow('One | Too short only one item')).toBeNull()
    expect(parseTutorCheck('Test?\nSame\nSame\nDifferent\n1 | Work')).toBeNull()
    expect(parseTutorCheck('Test?\nAAA\nBBB\nCCC\n5 | Not a valid choice')).toBeNull()
  })
  it('instructs the deployed answer path to handle course claims and use optional cards',()=>{
    const result=buildTutorSystemPrompt({mode:'explain_simple',academicContext:'',contextBlock:'',citations:[],leo:true})
    expect(result).toContain('leo-flow')
    expect(result).toContain("couldn't verify the syllabus scope")
    expect(result).toContain('100–220 words')
  })
})

it('recovers the exact alternate flow and quiz formats used by the live model',()=>{
  const response=[
    '**Concept flow**','',
    '```','leo-flow','Sensor | reads ambient temperature','Controller | compares reading to the set point','Relay | switches HVAC power on or off','```','',
    '**Quick check**','','What is the primary role of the relay in this system?  ',
    '1. Measure temperature  ','2. Compare temperature to setpoint  ','3. Switch HVAC power on/off  ','',
    'Correct answer: 3 | The relay physically controls the HVAC power based on the controller’s decision.  ','',
    '*General knowledge – not sourced from a specific syllabus.*',
  ].join('\n')
  render(<TutorReply content={response} streaming={false}/>)
  expect(screen.getByRole('figure',{name:'Concept flow'})).toHaveTextContent('Controller')
  expect(screen.queryByText(/physically controls/i)).not.toBeInTheDocument()
  fireEvent.click(screen.getByRole('button',{name:/switch HVAC power/i}))
  expect(screen.getByRole('status')).toHaveTextContent('Correct.')
  expect(screen.getByText(/not sourced from a specific syllabus/i)).toBeInTheDocument()
})

it('preserves numbered text inside deliberate code samples',()=>{
  const literal=['```txt','Quick check','Example output','1. A result','2. A file','3. A reply','','Answer: 2 | This is literal output.','```'].join('\n')
  expect(formatTutorMarkdown(literal)).toBe(literal)
})
