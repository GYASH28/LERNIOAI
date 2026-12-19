import { fireEvent, render, screen } from '@testing-library/react'
import { expect, it } from 'vitest'
import { aliasFrequency, sampleWave } from './sampling-model'
import { SamplingModule } from './sampling-module'
import { transformPoint } from './graphics-transform-model'
import { GraphicsTransformLab } from './graphics-transform-lab'

it('derives the alias and encodes actual sampled values as fixed-width binary words', () => {
  expect(aliasFrequency(9,12)).toBe(3)
  expect(aliasFrequency(17,12)).toBe(5)
  expect(aliasFrequency(9,0)).toBeNull()
  const samples = sampleWave(3,12,3)
  expect(samples[1]).toMatchObject({ value:1, quantized:1, word:'111' })
  expect(samples[3]).toMatchObject({ value:-1, quantized:-1, word:'000' })
  expect(samples).toHaveLength(13)
  expect(sampleWave(3,12,0)).toEqual([])
})
it('changes the sampling diagram and bitrate through the actual controls', () => {
  render(<SamplingModule />)
  expect(screen.getByText('48 bits/s')).toBeInTheDocument()
  fireEvent.click(screen.getByRole('button',{name:'Try undersampling'}))
  expect(screen.getByRole('status')).toHaveTextContent('alias to a 3 Hz')
  expect(screen.getByText('36 bits/s')).toBeInTheDocument()
  fireEvent.change(screen.getByRole('slider',{name:/Word length/}),{target:{value:5}})
  expect(screen.getByText('60 bits/s')).toBeInTheDocument()
})
it('applies transforms in the selected order in both model and live component', () => {
  expect(transformPoint({x:1,y:0},90,{x:3,y:0},'rotate-first')).toEqual({x:3,y:1})
  expect(transformPoint({x:1,y:0},90,{x:3,y:0},'translate-first')).toEqual({x:0,y:4})
  render(<GraphicsTransformLab />)
  expect(screen.getByRole('status')).toHaveTextContent('(3, 1)')
  fireEvent.change(screen.getByRole('combobox',{name:'Operation order'}),{target:{value:'translate-first'}})
  expect(screen.getByRole('status')).toHaveTextContent('(0, 4)')
})
