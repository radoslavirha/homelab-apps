export class Foo {
    public readonly name = "foo";

    public greet(): string {
        return `Hello ${ this.name }`;
    }
}
