import dados from 'virtual:dados'
import { lerConfig } from '../domain/config.ts'
import { lerOrdem, naOrdem } from '../domain/ordem.ts'
import { prepararSpot } from '../domain/spot-de-treino.ts'
import { carregarSpots } from '../domain/spot.ts'

export const config = lerConfig(dados.config)
/** Sempre nesta ordem, em todas as telas. */
export const spots = naOrdem(carregarSpots(dados.spots), lerOrdem(dados.jornada)).map((s) => prepararSpot(s, config))
export const spotPorId = new Map(spots.map((s) => [s.id, s]))
