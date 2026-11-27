import { Pipe, PipeTransform } from '@angular/core';

// Preço em reais: 12 -> "R$ 12,00"
@Pipe({ name: 'brl' })
export class BrlPipe implements PipeTransform {
  private readonly fmt = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
  transform(valor: number): string {
    return this.fmt.format(valor);
  }
}

// Nota com vírgula: 4.5 -> "4,5"
@Pipe({ name: 'notaBr' })
export class NotaBrPipe implements PipeTransform {
  private readonly fmt = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  transform(valor: number): string {
    return this.fmt.format(valor);
  }
}

// Data em português: "2026-11-23T..." -> "23/11/2026"
@Pipe({ name: 'dataBr' })
export class DataBrPipe implements PipeTransform {
  private readonly fmt = new Intl.DateTimeFormat('pt-BR');
  transform(valor: string): string {
    return this.fmt.format(new Date(valor));
  }
}

// Data e hora: "2026-11-23T14:05:00" -> "23/11/2026 14:05"
@Pipe({ name: 'dataHoraBr' })
export class DataHoraBrPipe implements PipeTransform {
  private readonly fmt = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
  transform(valor: string): string {
    // O banco guarda sem fuso; sem o "Z" o navegador interpreta como horário local.
    return this.fmt.format(new Date(valor));
  }
}
