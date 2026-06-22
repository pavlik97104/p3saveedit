export class SaveEditError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'SaveEditError'
  }
}

export class MalformedFileError extends SaveEditError {
  constructor(message: string) {
    super(message)
    this.name = 'MalformedFileError'
  }
}

export class WrongRegionError extends SaveEditError {
  readonly titleId: string

  constructor(message: string, titleId: string) {
    super(message)
    this.name = 'WrongRegionError'
    this.titleId = titleId
  }
}

export class InvalidBlockSizeError extends MalformedFileError {
  constructor(size: number) {
    super(`SECURE.BIN size ${size} is not a multiple of 16 bytes`)
    this.name = 'InvalidBlockSizeError'
  }
}

export class UnsupportedEncryptionError extends SaveEditError {
  constructor(message: string) {
    super(message)
    this.name = 'UnsupportedEncryptionError'
  }
}
