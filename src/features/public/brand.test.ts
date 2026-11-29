import { describe, expect, it } from 'vitest'
import { brandDocumentTitle, tabBrandFromHost } from './brand'

describe('tabBrandFromHost', () => {
  it('usa NEXO en el dominio raíz y en www', () => {
    expect(tabBrandFromHost('nexo.example.org', 'nexo.example.org')).toBe('NEXO')
    expect(tabBrandFromHost('www.nexo.example.org', 'nexo.example.org')).toBe('NEXO')
    expect(tabBrandFromHost('localhost', 'localhost')).toBe('NEXO')
  })

  it('usa el slug en subdominios de tenant', () => {
    expect(tabBrandFromHost('acme.nexo.example.org', 'nexo.example.org')).toBe('acme')
    expect(tabBrandFromHost('gobierno.localhost', 'localhost')).toBe('gobierno')
  })

  it('cae en NEXO para hosts desconocidos', () => {
    expect(tabBrandFromHost('127.0.0.1', 'localhost')).toBe('NEXO')
  })
})

describe('brandDocumentTitle', () => {
  it('antepone la página a la marca', () => {
    expect(brandDocumentTitle('Catálogo', 'NEXO')).toBe('Catálogo · NEXO')
    expect(brandDocumentTitle('Catálogo', 'acme')).toBe('Catálogo · acme')
  })

  it('deja solo la marca cuando no hay página', () => {
    expect(brandDocumentTitle('', 'NEXO')).toBe('NEXO')
    expect(brandDocumentTitle('acme', 'acme')).toBe('acme')
  })
})
